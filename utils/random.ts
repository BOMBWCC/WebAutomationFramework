// TODO: 当前未被引用，预留给后续随机数据生成
export function randomSuffix(): string {
  return `${Date.now()}${Math.floor(Math.random() * 1000)}`;
}
