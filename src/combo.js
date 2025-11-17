import { combineOnePerGroup, pickGroups } from "./combo_utils.js";

export function buildItems(itemCountsArr) {
  // console.log('itemCountsArr: ', itemCountsArr)

  const all = [];
  itemCountsArr.forEach((count, idx) => {
    const prefix = String.fromCharCode(65 + idx); // 65 -> 'A'
    for (let k = 1; k <= count; k++) {
      all.push({ code: `${prefix}${k}`, prefix, typeIndex: idx, seqNum: k });
    }
  });

  // console.log('all: ', all)

  return all;
}

export function generateCombinations(itemCountsArr, eachComboSize) {
  const groups = itemCountsArr
    .map((itemCount, idx) => ({
      idx,
      prefix: String.fromCharCode(65 + idx),
      items: Array.from({ length: itemCount }, (value, index) => `${String.fromCharCode(65 + idx)}${index + 1}`)
    }))
    .filter(g => g.items.length > 0);

  // console.log('groups', groups)
  if (eachComboSize <= 0 || eachComboSize > groups.length) return [];


  const groupCombos = pickGroups(groups, eachComboSize);

  // console.log('groupCombos', groupCombos)

  const combos = [];
  for (const gc of groupCombos) {
    // console.log('gc', gc)
    const itemLists = gc.map(g => g.items);
    // console.log('itemLists', itemLists)
    combos.push(...combineOnePerGroup(itemLists));
  }

  return combos;
}


