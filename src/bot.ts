import { Update, Start, Hears, On, Ctx } from 'nestjs-telegraf';
import { Context } from 'telegraf';

interface Question {
    a: number;
    b: number;
    op: string;
    answer: number;
}
interface SessionData {
    questions: Question[];
    index: number;
    score: number;
}

@Update()
export class BotService {
    private sessions = new Map<number, SessionData>();

    private randInt(min: number, max: number) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    private makeQuestion(): Question {
        const ops = ['+', '-', '*'];
        const op = ops[this.randInt(0, ops.length - 1)];
        let a = this.randInt(1, 12);
        let b = this.randInt(1, 12);
        if (op === '-' && b > a) [a, b] = [b, a];
        const answer = op === '+' ? a + b : op === '-' ? a - b : a * b;
        return { a, b, op, answer };
    }

    private generateSet(): Question[] {
        const arr: Question[] = [];
        for (let i = 0; i < 10; i++) arr.push(this.makeQuestion());
        return arr;
    }

    private extractText(ctx: Context): string {
        const msgText =
            (ctx.message as any)?.text ??
            (ctx.update as any)?.message?.text ??
            (ctx.update as any)?.edited_message?.text ??
            (ctx.callbackQuery as any)?.data ??
            '';
        return String(msgText);
    }

    @Start()
    async onStart(@Ctx() ctx: Context) {
        const chatId = ctx.chat?.id;
        if (!chatId) return;

        const session: SessionData = {
            questions: this.generateSet(),
            index: 0,
            score: 0,
        };
        this.sessions.set(chatId, session);

        const q = session.questions[0];
        await ctx.reply(`Salom! 10 ta savol:\n\nSavol 1/10:\n${q.a} ${q.op} ${q.b} = ?`);
    }

    @Hears(/^\s*-?\d+\s*$/)
    async onAnswer(@Ctx() ctx: Context) {
        const chatId = ctx.chat?.id;
        if (!chatId) return;

        const session = this.sessions.get(chatId);
        if (!session) {
            return ctx.reply('Boshlash uchun /start ni bosing.');
        }

        const text = this.extractText(ctx).trim();
        const userAnswer = Number(text);
        const q = session.questions[session.index];

        if (Number.isNaN(userAnswer)) {
            return ctx.reply('Iltimos, faqat raqam kiriting.');
        }

        if (userAnswer === q.answer) {
            session.score++;
            await ctx.reply('To‘g‘ri!');
        } else {
            await ctx.reply(`Noto‘g‘ri. To‘g‘ri javob: ${q.answer}`);
        }

        session.index++;

        if (session.index >= session.questions.length) {
            this.sessions.delete(chatId);
            await ctx.reply(
                `Test tugadi! Siz: ${session.score}/${session.questions.length}\n\nYana boshlash uchun /yana ni bosing.`
            );
            return;
        }

        const next = session.questions[session.index];
        this.sessions.set(chatId, session);
        await ctx.reply(`Savol ${session.index + 1}/10:\n${next.a} ${next.op} ${next.b} = ?`);
    }

    @Hears('/yana')
    async onYana(@Ctx() ctx: Context) {
        const chatId = ctx.chat?.id;
        if (!chatId) return;

        const session: SessionData = {
            questions: this.generateSet(),
            index: 0,
            score: 0,
        };
        this.sessions.set(chatId, session);

        const q = session.questions[0];
        await ctx.reply(`Yangi test boshlanadi! 10 ta savol:\n\nSavol 1/10:\n${q.a} ${q.op} ${q.b} = ?`);
    }

    @On('text')
    async onText(@Ctx() ctx: Context) {
        const txt = this.extractText(ctx);
        const chatId = ctx.chat?.id;
        const session = chatId ? this.sessions.get(chatId) : null;

        if (!session) {
            return ctx.reply('Iltimos, /start yoki /yana ni bosing va testni boshlang.');
        }

        if (!/^\s*-?\d+\s*$/.test(txt)) {
            return ctx.reply('Iltimos, faqat raqam kiriting.');
        }
    }
}
