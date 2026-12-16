import {
  asksForCall,
  cleanReply,
  mustCollect,
  parseAnswer,
  recent,
  settle,
  siteFacts,
  usesCjk,
  withLanguage,
} from './chat.prompt';
import { nextCut, replyEnded, replySoFar, stepSoFar } from './chat.stream';
import { ChatService } from './chat.service';
import { RateLimit } from './rate-limit';

const answer = (o: object) =>
  JSON.stringify({
    need: '',
    service: 'ระบบ ERP',
    step: 'talk',
    reply: 'สวัสดีค่ะ',
    ...o,
  });

describe('chat prompt', () => {
  it('keeps the question about sales and the step together', () => {
    expect(settle('talk', 'ต้องการให้ฝ่ายขายติดต่อกลับไหมคะ').step).toBe(
      'offer',
    );
    expect(
      settle('talk', 'ทีมงานจะยืนยันให้ค่ะ มีอะไรอยากถามเพิ่มไหมคะ').step,
    ).toBe('talk');
    expect(
      settle('talk', 'ติดต่อทีมงานได้เลยค่ะ ตอนนี้ใช้ระบบอะไรอยู่ไหมคะ').step,
    ).toBe('talk');
    expect(settle('offer', 'สรุปคืออยากได้ ERP ค่ะ').reply).toMatch(
      /ติดต่อกลับไหมคะ$/,
    );
    expect(settle('offer', 'You need a booking system.').reply).toMatch(
      /contact you\?$/,
    );
  });

  it('reads an answer and refuses a broken one', () => {
    expect(
      parseAnswer(answer({ step: 'yes', need: 'คลัง <b>3</b> สาขา' })),
    ).toMatchObject({ step: 'yes', need: 'คลัง 3 สาขา' });
    expect(parseAnswer(answer({ service: 'อื่น', step: 'x' }))).toMatchObject({
      service: 'ยังไม่แน่ใจ',
      step: 'talk',
    });
    expect(parseAnswer('{"reply": "ขา')).toBeNull();
    expect(parseAnswer(answer({ reply: ' ' }))).toBeNull();
  });

  it('shows plain text only', () => {
    expect(cleanReply('**ได้ค่ะ** — ลองดู 😊 555\n- ข้อแรก 适用')).toBe(
      'ได้ค่ะ ลองดู\nข้อแรก',
    );
    expect(cleanReply('เริ่ม 5550 บาท')).toBe('เริ่ม 5550 บาท');
  });

  it('sends the recent turns, starting with the visitor', () => {
    const t = Array.from({ length: 21 }, (_, i) => ({
      role: i % 2 ? ('assistant' as const) : ('user' as const),
      content: String(i),
    }));
    expect(recent(t)[0].role).toBe('user');
    expect(recent(t)).toHaveLength(15);
    expect(
      withLanguage([{ role: 'user', content: 'need an ERP' }])[0].content,
    ).toContain('not in Thai');
    expect(
      withLanguage([{ role: 'user', content: 'ใช้ excel อยู่' }])[0].content,
    ).toBe('ใช้ excel อยู่');
  });

  it('builds facts from whatever the CMS holds', () => {
    const c = { phone: '02', email: 'a@b.c' };
    expect(siteFacts({}, c)).toContain('โทร 02');
    const f = siteFacts(
      {
        pricing: {
          tiers: [
            { name: 'Pro', th: 'โต', base: 149000, disc: 119000, feats: ['x'] },
            { name: 'Ent', base: 0, custom: true },
          ],
        },
      },
      c,
    );
    expect(f).toContain('119,000 บาท');
    expect(f).toContain('ประเมินราคาตามขอบเขตงาน');
  });
});

describe('RateLimit', () => {
  it('counts per key inside the window', () => {
    const r = new RateLimit([{ max: 2, ms: 1000 }]);
    expect([
      r.take('a', 0),
      r.take('a', 1),
      r.take('a', 2),
      r.take('b', 2),
      r.take('a', 1002),
    ]).toEqual([true, true, false, true, true]);
  });
});

it('drops a stray bracket at the end of a reply', () =>
  expect(cleanReply('ดูแลลูกค้า?{')).toBe('ดูแลลูกค้า?'));

describe('mustCollect', () => {
  const user = (content: string) => [{ role: 'user' as const, content }];
  it.each([
    'อยากได้ ERP โรงงาน ให้โทรมาเลย',
    'ให้ฝ่ายขายติดต่อกลับหน่อย',
    'รบกวนโทรกลับด้วยครับ',
    'please call me tomorrow',
  ])('a visitor who asks for a call: %s', (t) =>
    expect(mustCollect('อยากให้โทรตอนไหนดีคะ', user(t))).toBe(true),
  );
  it.each([
    'ลูกค้าโทรมาเยอะ จดไม่ทัน อยากได้ CRM',
    'ยังไม่ต้องให้ใครโทรมา',
    'ให้ฝ่ายขายโทรมาได้ไหม',
    'อยากให้ระบบเตือนให้โทรหาลูกค้า',
  ])('leaves the rest to the model: %s', (t) =>
    expect(mustCollect('เข้าใจค่ะ', user(t))).toBe(false),
  );
  it.each([
    'ขอบคุณค่ะ ได้บันทึกข้อมูลแล้ว ทีมงานจะติดต่อกลับโดยเร็วที่สุดนะคะ',
    'ส่งเรื่องให้ฝ่ายขายเรียบร้อยแล้วค่ะ',
    'Thanks, our team will contact you soon.',
  ])('a claim that something was sent: %s', (r) =>
    expect(mustCollect(r, user('ขอบคุณ'))).toBe(true),
  );
  it('never shows a false claim', () =>
    expect(
      parseAnswer(
        answer({ reply: 'ได้บันทึกข้อมูลแล้ว ทีมงานจะติดต่อกลับค่ะ' }),
        user('0811111111'),
      ),
    ).toMatchObject({ step: 'yes', reply: 'ได้เลยค่ะ' }));
  it('keeps the claim after a real send, and a conditional one', () => {
    expect(
      mustCollect('ทีมงานจะติดต่อกลับภายใน 24 ชั่วโมงค่ะ', [
        { role: 'assistant', content: 'ส่งเรื่องให้ฝ่ายขายแล้วค่ะ' },
        ...user('จะโทรมาเมื่อไหร่'),
      ]),
    ).toBe(false);
    expect(
      mustCollect(
        'เมื่อลงทะเบียนแล้ว ทีมงานจะติดต่อกลับภายใน 24 ชั่วโมงค่ะ',
        user('ลงทะเบียนแล้วเป็นไง'),
      ),
    ).toBe(false);
  });
});

describe('ChatService', () => {
  const cms = {
    getHome: () => Promise.resolve({ data: {} }),
    getSettings: () => Promise.resolve({}),
  };
  const env = { ...process.env };
  const ok = (content: string) => ({
    ok: true,
    json: () => Promise.resolve({ choices: [{ message: { content } }] }),
  });
  let f: jest.SpyInstance;
  let s: ChatService;
  beforeEach(() => {
    process.env.CHAT_LLM_URL = 'http://llm/v1/';
    process.env.CHAT_LLM_KEY = 'k';
    s = new ChatService(cms as never);
    f = jest.spyOn(global, 'fetch');
  });
  afterEach(() => {
    f.mockRestore();
    process.env = { ...env };
  });

  it('is off without its settings', async () => {
    delete process.env.CHAT_LLM_KEY;
    expect(s.wake()).toBe('off');
    await expect(s.reply([{ role: 'user', content: 'x' }])).rejects.toThrow();
    expect(f).not.toHaveBeenCalled();
  });

  it('answers, then counts as ready', async () => {
    f.mockResolvedValue(ok(answer({})));
    expect(s.state()).toBe('waking');
    await expect(
      s.reply([{ role: 'user', content: 'x' }]),
    ).resolves.toMatchObject({ reply: 'สวัสดีค่ะ' });
    expect(f.mock.calls[0][0]).toBe('http://llm/v1/chat/completions');
    expect(s.state()).toBe('ready');
  });

  it('tries an unreadable answer once more', async () => {
    f.mockResolvedValueOnce(ok('')) // wakes the model
      .mockResolvedValueOnce(ok('{'))
      .mockResolvedValueOnce(ok(answer({})));
    await expect(
      s.reply([{ role: 'user', content: 'x' }]),
    ).resolves.toBeTruthy();
  });

  it('pauses after a failure instead of calling again', async () => {
    f.mockRejectedValue(new Error('down'));
    await expect(
      s.reply([{ role: 'user', content: 'x' }]),
    ).rejects.toMatchObject({ response: { reason: 'off' } });
    expect(s.state()).toBe('off');
    await expect(s.reply([{ role: 'user', content: 'x' }])).rejects.toThrow();
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('sends two at a time and lets the rest wait', async () => {
    let now = 0;
    let most = 0;
    f.mockImplementation(async () => {
      most = Math.max(most, ++now);
      await new Promise((r) => setTimeout(r, 5));
      now--;
      return ok(answer({}));
    });
    const all = await Promise.allSettled(
      Array.from({ length: 12 }, () =>
        s.reply([{ role: 'user', content: 'x' }]),
      ),
    );
    expect(most).toBe(2);
    expect(all.filter((r) => r.status === 'fulfilled')).toHaveLength(10);
  });

  it('wakes the model once', async () => {
    f.mockResolvedValue(ok('{'));
    expect(s.wake()).toBe('waking');
    s.wake();
    await new Promise((r) => setTimeout(r, 10));
    expect(f).toHaveBeenCalledTimes(1);
    expect(s.wake()).toBe('ready');
  });
});

describe('a reply that is still being written', () => {
  it('reads what is there', () => {
    const raw = '{"step":"offer","reply":"สวัสดีค่ะ \\"PMN\\" ทำ';
    expect(stepSoFar('{"step":"of')).toBe('');
    expect(stepSoFar(raw)).toBe('offer');
    expect(replySoFar('{"step":"talk","rep')).toBe('');
    expect(replySoFar(raw)).toBe('สวัสดีค่ะ "PMN" ทำ');
    expect(replySoFar('{"reply":"ก\\u0e0')).toBe('ก');
    expect(replyEnded(raw)).toBe(false);
    expect(replyEnded(raw + '","service":"')).toBe(true);
  });

  it('cuts where a speaker would pause', () => {
    const cuts = (t: string) => {
      const out: string[] = [];
      for (let at = 0, to = nextCut(t, 0); to; at = to, to = nextCut(t, at))
        out.push(t.slice(at, to).trim());
      return out;
    };
    expect(
      cuts('เข้าใจค่ะ ตอนนี้ใช้โปรแกรมอะไรจัดการสต็อกอยู่คะ มีกี่สาขา'),
    ).toEqual(['เข้าใจค่ะ', 'ตอนนี้ใช้โปรแกรมอะไรจัดการสต็อกอยู่คะ']);
    expect(cuts('Yes, we do! How many rooms do you have? Tell')).toEqual([
      'Yes, we do!',
      'How many rooms do you have?',
    ]);
    expect(cuts('可以的，我们做ERP系统。请问')).toEqual([
      '可以的，我们做ERP系统。',
    ]);
    // a price is never split
    expect(
      cuts('ราคาเริ่มต้นของแพ็กเกจเล็กที่สุดคือ 28,000 บาทสำหรับระบบเดียว'),
    ).toEqual([]);
  });
});

it('adds the language and the spoken style next to the last message only', () => {
  const turns = [
    { role: 'user' as const, content: 'สวัสดี' },
    { role: 'user' as const, content: 'How much?' },
  ];
  const r = withLanguage(turns, 'en', true);
  expect(r[0]).toBe(turns[0]);
  expect(r[1].content).toMatch(/^How much\?[\s\S]*เสียง[\s\S]*English/);
  expect(withLanguage([turns[0]], 'th')).toEqual([turns[0]]);
});

it('keeps Chinese and Japanese only for a visitor who uses them', () => {
  expect(usesCjk([{ role: 'user', content: '你好' }])).toBe(true);
  expect(usesCjk([{ role: 'user', content: 'สวัสดี' }])).toBe(false);
  expect(cleanReply('はい、作れますよ。', true)).toBe('はい、作れますよ。');
});

it('hears a request to be called', () => {
  expect(
    asksForCall([{ role: 'user', content: 'ให้ฝ่ายขายโทรกลับมาหน่อยค่ะ' }]),
  ).toBe(true);
  expect(asksForCall([{ role: 'user', content: 'ราคาเท่าไหร่คะ' }])).toBe(
    false,
  );
});
