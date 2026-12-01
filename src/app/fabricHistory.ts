/**
 * @file 封装可撤销的画布命令及历史执行入口。
 */
import FabricCommand from './fabricCommand';

/** 保存画布命令及当前游标，撤销后新增命令会丢弃原有重做分支。 */
class FabricHistory {
  public index;
  public commands: FabricCommand[];
  constructor() {
    this.commands = [];
    this.index = 0;
  }
  getIndex() {
    return this.index;
  }
  /** 回退一个已执行命令并调用其撤销方法。 */
  back() {
    if (this.index > 0) {
      const command = this.commands[--this.index];
      command.undo();
    }
    return this;
  }
  /** 重放游标后的一个命令，已到历史末尾时不操作。 */
  forward() {
    if (this.index < this.commands.length) {
      const command = this.commands[this.index++];
      command.execute();
    }
    return this;
  }
  /** 追加新命令，先删除游标之后的旧分支，避免重做回到失效状态。 */
  add(command: FabricCommand) {
    if (this.commands.length) {
      this.commands.splice(this.index, this.commands.length - this.index);
    }
    this.commands.push(command);
    this.index++;
    return this;
  }
  /** 清空命令与游标，通常用于新文档或重置编辑器。 */
  clear() {
    this.commands.length = 0;
    this.index = 0;
    return this;
  }
}

export default FabricHistory;
