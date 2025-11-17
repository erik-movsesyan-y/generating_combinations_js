import { z } from "zod";

export const MAX_GROUPS = 26;
export const MAX_ITEMS_PER_GROUP = 100;
export const MAX_LENGTH = 10;
export const MAX_COMBOS = 100000;

export function countCombos(itemCountsArr, eachComboSize) {
    console.log('eachComboSize', eachComboSize)
    const groupsSize = itemCountsArr.filter(count => count > 0);
    if (eachComboSize <= 0 || eachComboSize > groupsSize.length) return 0;

    let total = 0;
    const estimateComboCountByGroups = (start, choose, prod) => {
        if (prod > MAX_COMBOS) return;
        if (choose === 0) { total += prod; return; }
        for (let i = start; i <= groupsSize.length - choose; i++) {
            const next = prod * groupsSize[i];
            console.log('groupsSize[i]: ', groupsSize[i])
            console.log('next: ', next)
            if (next > MAX_COMBOS) continue;
            estimateComboCountByGroups(i + 1, choose - 1, next);
            if (total > MAX_COMBOS) return;
        }
    };
    estimateComboCountByGroups(0, eachComboSize, 1);
    return total;
}

const isNumber = (v) => !Number.isNaN(v);
const nonNegInt = z
    .coerce.number()
    .refine(isNumber, { message: "Value must be a number" })
    .int({ message: "Value must be an integer" })
    .min(0, { message: "Value must be >= 0" });

export const GenerateSchema = z
    .object({
        items: z
            .array(nonNegInt, { message: "`items` must be an array" })
            .nonempty({ message: "`items` must not be empty" })
            .max(MAX_GROUPS, { message: `At most ${MAX_GROUPS} groups are supported (A-Z)` })
            .refine(arr => arr.every(n => n <= MAX_ITEMS_PER_GROUP), {
                message: `Each group may have at most ${MAX_ITEMS_PER_GROUP} items`,
            }),
        length: z
            .coerce.number()
            .refine(isNumber, { message: "`length` must be a number" })
            .int({ message: "`length` must be an integer" })
            .min(1, { message: "`length` must be >= 1" })
            .max(MAX_LENGTH, { message: `Maximum allowed combination length is ${MAX_LENGTH}` }),
    })
    .superRefine((val, ctx) => {
        const nonEmptyGroups = val.items.filter(n => n > 0).length;
        if (val.length > nonEmptyGroups) {
            ctx.addIssue({
                code: "custom",
                path: ["length"],
                message: "`length` cannot exceed the number of non-empty groups"
            });
        }
        const estimated = countCombos(val.items, val.length);
        if (estimated > MAX_COMBOS) {
            ctx.addIssue({
                code: "custom",
                path: ["items"],
                message: `Combination space too large (estimated ${estimated}, limit ${MAX_COMBOS})`
            });
        }
    });

