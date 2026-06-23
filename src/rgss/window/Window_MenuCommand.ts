import { WindowCommand } from './WindowCommand';

export class Window_MenuCommand extends WindowCommand {
  constructor(x: number, y: number, width: number, height: number, callback?: (index: number) => void) {
    super(x, y, width, height, ['物品', '技能', '装备', '状态', '存档', '退出', '练功'], callback);
  }
}
