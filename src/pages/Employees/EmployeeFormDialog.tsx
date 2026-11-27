import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useData } from '@/context/data-context';
import type { EmployeeStatus, IEmployee } from '@/data/types';
import { nextId } from '@/lib/store';
import { TODAY } from '@/lib/date';

interface IEmployeeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: IEmployee | null;
}

const blank = (): IEmployee => ({
  id: '',
  code: '',
  name: '',
  gender: '男',
  phone: '',
  idCard: '',
  email: '',
  deptId: 'd3',
  position: '保安员',
  level: 2,
  hireDate: TODAY,
  status: 'probation',
  contractEnd: '2029-12-31',
  birth: '1995-01-01',
  education: '高中',
  emergency: '',
  shiftId: 's1',
  hue: 168,
});

export default function EmployeeFormDialog({ open, onOpenChange, initial }: IEmployeeFormDialogProps) {
  const { state, saveEmployee } = useData();
  const [draft, setDraft] = useState<IEmployee>(() => initial ?? blank());

  const set = (patch: Partial<IEmployee>) => setDraft((prev) => ({ ...prev, ...patch }));

  const submit = () => {
    if (draft.name.trim() === '' || draft.phone.trim() === '') return;
    const employee: IEmployee = {
      ...draft,
      id: draft.id || nextId('e'),
      code: draft.code || `HS-${String(state.employees.length + 1).padStart(3, '0')}`,
      name: draft.name.trim(),
      hue: draft.hue || (draft.name.length * 37) % 360,
    };
    saveEmployee(employee);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-[620px] overflow-y-auto rounded-[4px]">
        <DialogHeader>
          <DialogTitle className="text-[15px]">{initial ? '编辑员工档案' : '员工数字化建档'}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3 py-1 sm:grid-cols-2">
          <div>
            <Label className="text-[12px]">姓名</Label>
            <Input
              value={draft.name}
              onChange={(event) => set({ name: event.target.value })}
              placeholder="请输入真实姓名"
              className="mt-1 h-8 rounded-[3px] text-[12.5px]"
            />
          </div>
          <div>
            <Label className="text-[12px]">性别</Label>
            <Select value={draft.gender} onValueChange={(value) => set({ gender: value as '男' | '女' })}>
              <SelectTrigger className="mt-1 h-8 rounded-[3px] text-[12.5px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="男" className="text-[12.5px]">
                  男
                </SelectItem>
                <SelectItem value="女" className="text-[12.5px]">
                  女
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[12px]">所属部门</Label>
            <Select value={draft.deptId} onValueChange={(value) => set({ deptId: value })}>
              <SelectTrigger className="mt-1 h-8 rounded-[3px] text-[12.5px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {state.departments.map((item) => (
                  <SelectItem key={item.id} value={item.id} className="text-[12.5px]">
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[12px]">岗位</Label>
            <Input
              value={draft.position}
              onChange={(event) => set({ position: event.target.value })}
              className="mt-1 h-8 rounded-[3px] text-[12.5px]"
            />
          </div>
          <div>
            <Label className="text-[12px]">手机号</Label>
            <Input
              value={draft.phone}
              onChange={(event) => set({ phone: event.target.value })}
              placeholder="打卡账号绑定手机号"
              className="mt-1 h-8 rounded-[3px] font-mono text-[12.5px]"
            />
          </div>
          <div>
            <Label className="text-[12px]">身份证号</Label>
            <Input
              value={draft.idCard}
              onChange={(event) => set({ idCard: event.target.value })}
              className="mt-1 h-8 rounded-[3px] font-mono text-[12.5px]"
            />
          </div>
          <div>
            <Label className="text-[12px]">邮箱</Label>
            <Input
              value={draft.email}
              onChange={(event) => set({ email: event.target.value })}
              className="mt-1 h-8 rounded-[3px] text-[12.5px]"
            />
          </div>
          <div>
            <Label className="text-[12px]">出生日期</Label>
            <Input
              type="date"
              value={draft.birth}
              onChange={(event) => set({ birth: event.target.value })}
              className="mt-1 h-8 rounded-[3px] font-mono text-[12px]"
            />
          </div>
          <div>
            <Label className="text-[12px]">学历</Label>
            <Input
              value={draft.education}
              onChange={(event) => set({ education: event.target.value })}
              className="mt-1 h-8 rounded-[3px] text-[12.5px]"
            />
          </div>
          <div>
            <Label className="text-[12px]">职级</Label>
            <Input
              type="number"
              value={draft.level}
              onChange={(event) => set({ level: Number(event.target.value) })}
              className="mt-1 h-8 rounded-[3px] font-mono text-[12.5px]"
            />
          </div>
          <div>
            <Label className="text-[12px]">入职日期</Label>
            <Input
              type="date"
              value={draft.hireDate}
              onChange={(event) => set({ hireDate: event.target.value })}
              className="mt-1 h-8 rounded-[3px] font-mono text-[12px]"
            />
          </div>
          <div>
            <Label className="text-[12px]">合同到期</Label>
            <Input
              type="date"
              value={draft.contractEnd}
              onChange={(event) => set({ contractEnd: event.target.value })}
              className="mt-1 h-8 rounded-[3px] font-mono text-[12px]"
            />
          </div>
          <div>
            <Label className="text-[12px]">默认班次</Label>
            <Select value={draft.shiftId} onValueChange={(value) => set({ shiftId: value })}>
              <SelectTrigger className="mt-1 h-8 rounded-[3px] text-[12.5px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {state.shifts.map((item) => (
                  <SelectItem key={item.id} value={item.id} className="text-[12.5px]">
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[12px]">紧急联系人</Label>
            <Input
              value={draft.emergency}
              onChange={(event) => set({ emergency: event.target.value })}
              className="mt-1 h-8 rounded-[3px] text-[12.5px]"
            />
          </div>
          <div>
            <Label className="text-[12px]">用工状态</Label>
            <Select value={draft.status} onValueChange={(value) => set({ status: value as EmployeeStatus })}>
              <SelectTrigger className="mt-1 h-8 rounded-[3px] text-[12.5px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active" className="text-[12.5px]">
                  在职
                </SelectItem>
                <SelectItem value="probation" className="text-[12.5px]">
                  试用期
                </SelectItem>
                <SelectItem value="resigned" className="text-[12.5px]">
                  已离职
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            size="sm"
            className="rounded-[3px] text-[12.5px]"
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>
          <Button
            size="sm"
            className="rounded-[3px] text-[12.5px]"
            onClick={submit}
            disabled={draft.name.trim() === '' || draft.phone.trim() === ''}
          >
            {initial ? '保存档案' : '建档并入库'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
