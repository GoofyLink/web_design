/**
 * @file 封装旧编辑器画布命令，供快捷键和历史记录调用。
 */
import { Object as FabricObject } from 'fabric';

/** 保存目标对象变更前后的属性，供历史记录重放和撤销。 */
class FabricCommand {
  public receiver: FabricObject;
  public state: any;
  public prevState: any;
  public stateProperties: any;
  constructor(receiver: FabricObject) {
    this.receiver = receiver;

    this._initStateProperties();
    this.state = {};
    this.prevState = {};

    this._saveState();
    this._savePrevState();
  }
  /** 还原命令完成态并重算对象控制点坐标。 */
  execute() {
    this._restoreState();
    this.receiver.setCoords();
  }
  /** 还原命令执行前的状态并重算控制点坐标。 */
  undo() {
    this._restorePrevState();
    this.receiver.setCoords();
  }
  _initStateProperties() {
    this.stateProperties = Object.keys(this.receiver._stateProperties);
  }
  _restoreState() {
    this._restore(this.state);
  }
  _restorePrevState() {
    this._restore(this.prevState);
  }
  /** 仅还原命令记录的属性集合，不替换整个 Fabric 实例。 */
  _restore(state: any) {
    this.stateProperties.forEach((prop) => {
      this.receiver.set(prop, state[prop]);
    });
  }
  _saveState() {
    this.stateProperties.forEach((prop) => {
      this.state[prop] = this.receiver.get(prop);
    });
  }
  _savePrevState() {
    if (this.receiver._stateProperties) {
      this.stateProperties.forEach((prop) => {
        this.prevState[prop] = this.receiver._stateProperties[prop];
      });
    }
  }
}

export default FabricCommand;
