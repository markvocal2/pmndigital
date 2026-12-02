import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateLeadDto } from './dto';
import { LeadsService } from './leads.service';

const base = { type: 'CONTACT', name: 'ทดสอบ', email: 'visitor@example.com' };

async function phoneErrors(phone: unknown) {
  const dto = plainToInstance(CreateLeadDto, phone === undefined ? base : { ...base, phone });
  return (await validate(dto)).filter((e) => e.property === 'phone');
}

describe('CreateLeadDto phone (required)', () => {
  it.each(['0812345678', '081-234-5678', '+66 81 234 5678', '02-123-4567 ต่อ 12'])('accepts %s', async (p) => {
    expect(await phoneErrors(p)).toHaveLength(0);
  });

  it.each([undefined, null, '', '-', 'ไม่มี', '12345678', '0'.repeat(41), 812345678])('rejects %p', async (p) => {
    const errs = await phoneErrors(p);
    expect(errs).toHaveLength(1);
    // every message the visitor can get for this field talks about the phone number
    for (const m of Object.values(errs[0].constraints ?? {})) expect(m).toContain('เบอร์โทร');
  });
});

describe('LeadsService lead mail copy (cc)', () => {
  const env = { ...process.env };
  afterEach(() => {
    process.env = { ...env };
  });

  function make(contactEmail = 'support@pmndigital.co') {
    const sendLeadNotification = jest.fn().mockResolvedValue({ sent: true });
    const saved: Record<string, unknown>[] = [];
    const svc = new LeadsService(
      { create: (x: object) => ({ ...x }), save: async (x: Record<string, unknown>) => (saved.push(x), x) } as never,
      { getSettings: async () => ({ contactEmail }) } as never,
      { redeem: jest.fn() } as never,
      { isConfigured: () => true, sendLeadNotification } as never,
    );
    return { svc, sendLeadNotification, saved };
  }

  async function submit(svc: LeadsService) {
    await svc.create({ ...base, phone: ' 081-234-5678 ' } as CreateLeadDto, {});
    // the notification is fire-and-forget: let it run
    await new Promise((r) => setImmediate(r));
    await new Promise((r) => setImmediate(r));
  }

  it('copies support@ when the lead mail goes to someone else, and stores the trimmed phone', async () => {
    process.env.LEAD_NOTIFY_TO = 'owner@example.com';
    delete process.env.LEAD_NOTIFY_CC;
    const { svc, sendLeadNotification, saved } = make();
    await submit(svc);
    expect(saved[0].phone).toBe('081-234-5678');
    expect(sendLeadNotification).toHaveBeenCalledTimes(1);
    expect(sendLeadNotification.mock.calls[0].slice(1)).toEqual([['owner@example.com'], ['support@pmndigital.co']]);
  });

  it('does not copy an address that already receives the mail', async () => {
    delete process.env.LEAD_NOTIFY_TO;
    delete process.env.LEAD_NOTIFY_CC;
    const { svc, sendLeadNotification } = make('Support@pmndigital.co');
    await submit(svc);
    expect(sendLeadNotification.mock.calls[0].slice(1)).toEqual([['Support@pmndigital.co'], []]);
  });

  it('LEAD_NOTIFY_CC replaces the default, and an empty value switches the copy off', async () => {
    process.env.LEAD_NOTIFY_TO = 'owner@example.com';
    process.env.LEAD_NOTIFY_CC = 'sales@example.com, owner@example.com';
    let t = make();
    await submit(t.svc);
    expect(t.sendLeadNotification.mock.calls[0][2]).toEqual(['sales@example.com']);

    process.env.LEAD_NOTIFY_CC = '';
    t = make();
    await submit(t.svc);
    expect(t.sendLeadNotification.mock.calls[0][2]).toEqual([]);
  });
});
