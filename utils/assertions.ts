// TODO: 当前未被引用，预留给后续 AUTO_ 数据校验
export function isAutoData(name: string): boolean {
  return name.startsWith('AUTO_');
}
