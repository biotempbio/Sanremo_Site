// Compare dimensions of the same execution. Never use a family minimum as a SKU value.
export function checkCounter(row, filters) {
  const limits = [["width","ширина","мм"],["depth","глубина","мм"],["power","мощность","кВт"],["price","цена","₽"]];
  const blocked = [], missing = [];
  for (const [key,label,unit] of limits) {
    if (!filters[key]) continue;
    if (row[key] == null || row[key]<=0) missing.push(label);
    else if (row[key] > Number(filters[key].replace(",","."))) blocked.push(label+" "+String(row[key]).replace(".",",")+" "+unit);
  }
  if(filters.volts){
    if (!row.volts) missing.push("напряжение");
    else if(!row.volts.split(/[^0-9]+/).includes(filters.volts)) blocked.push("питание "+row.volts+" В");
  }
  if (filters.tall && row.height!=="Высокая") {
    if(!row.height || row.height==="Регулируемая") missing.push("высота под стакан");
    else blocked.push("высота группы");
  }
  if (filters.groups && row.groups !== Number(filters.groups)) blocked.push("число групп");
  if (filters.baristas==="2" && row.groups<2) blocked.push("меньше двух групп");
  if (filters.stock && !row.stock) blocked.push("под заказ");
  return {blocked,missing,status:blocked.length?"blocked":missing.length?"check":"match"};
}
