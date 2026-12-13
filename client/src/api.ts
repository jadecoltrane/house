import { QueryClient } from "@tanstack/react-query";

export const spaceQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export type MemberAnimal = "chick" | "gemini" | "grok" | "codex";
export type MemberStatus = "working" | "idle";
export type MemberActivityKind = "self" | "delegated" | null;

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  animal: MemberAnimal;
  status: MemberStatus;
  activity: MemberActivityKind;
  task: string;
  updated_at: string;
}

export interface ActivityItem {
  id: number;
  member_id: string;
  member_name: string;
  text: string;
  created_at: string;
}

export interface MilestoneItem {
  id: number;
  member_id: string;
  member_name: string;
  text: string;
  created_at: string;
}

export type DispatchTaskState =
  | "queued"
  | "approval"
  | "ready"
  | "web_wait"
  | "starting"
  | "running"
  | "web_sent"
  | "stopping"
  | "done"
  | "failed"
  | "timeout"
  | "cancelled";

export interface DispatchTask {
  id: string;
  memberId: "chii" | "gemini" | "grok" | "gpt-chat" | "gpt-astra";
  task: string;
  state: DispatchTaskState;
  revision: number;
  updatedAt: number;
  risk?: string;
  brief?: string;
  result?: string;
}

export interface JournalMessage {
  id: string;
  author: string;
  spot: string;
  mood: string;
  time: string;
  summary: string;
  body: string;
  reply_to?: string | null;
}

export interface RoomJournalData {
  revision: string;
  messages: JournalMessage[];
  context: {
    mood: string;
    residents: { id: string; name: string; card: string; reserved?: boolean }[];
    rules: string[];
    memories: string[];
  };
  tokenUpperBound: number;
  readers: Record<string, { contextTokens?: number | null; readTokens?: number | null }>;
}

export interface RoundTableOpinion {
  stance: string;
  evidence: string;
  risk: string;
}

export interface RoundTableCard {
  summary: string;
  acceptance: string;
  questions: {
    id: string;
    label: string;
    options: { id: string; label: string; spec: string }[];
  }[];
}

export interface RoundTableDetail {
  blind: boolean;
  opinions: Record<string, { first?: RoundTableOpinion; challenge?: RoundTableOpinion }>;
  meta: {
    id: string;
    question: string;
    state: "OPEN" | "OPINIONS" | "DECISION" | "EXECUTING" | "REVIEWING" | "SIGN_OFF" | "ARCHIVED" | "PAUSED" | "CANCELLED";
    revision: string;
    createdAt: string;
    participants: string[];
    timeline: { kind: string; member?: string; round?: number; blind?: boolean; visible?: string[]; at?: string }[];
    card?: RoundTableCard | null;
    frozen_spec?: {
      executor: string;
      acceptance: string;
      clauses: { question: string; choice: string; spec: string }[];
    } | null;
  };
}

export interface DebateTurn {
  id: string;
  round: number;
  member: string;
  side?: "support" | "oppose" | "mixed";
  position?: string;
  tldr?: string;
  body?: string;
  challenge?: string | null;
  weight?: number;
  truncated?: boolean;
  status: "OK" | "TIMEOUT";
}

export interface DebateDetail {
  id: string;
  question: string;
  state: "OPEN" | "RUNNING" | "SUMMARIZING" | "DONE";
  blind: boolean;
  round: number;
  maxRounds: number;
  maxTurns: number;
  spent: number;
  budget: number;
  createdAt: string;
  active_speaker?: string | null;
  redTeam?: boolean;
  redGuestReplaces?: string | null;
  focus: string[];
  board: Record<string, { side: string; tldr: string }>;
  turns: DebateTurn[];
  summary?: {
    kind: "authored" | "mechanical";
    consensus: string;
    differences: string[];
    hardest: string;
    questions: string[];
  } | null;
}

interface LocalVillaState {
  members: TeamMember[];
  activity: ActivityItem[];
  milestones: MilestoneItem[];
  tasks: DispatchTask[];
  journal: RoomJournalData;
  projects: RoundTableDetail[];
  debates: DebateDetail[];
}

const STORAGE_KEY = "pink-villa-local-state:v1";

function nowIso(offsetMin = 0): string {
  return new Date(Date.now() - offsetMin * 60_000).toISOString();
}

function initialState(): LocalVillaState {
  return {
    members: [
      { id: "chii", name: "小叽", role: "总管家 · 协调", animal: "chick", status: "idle", activity: null, task: "", updated_at: nowIso(4) },
      { id: "gemini", name: "Gemini", role: "策划 · 美术", animal: "gemini", status: "idle", activity: null, task: "", updated_at: nowIso(9) },
      { id: "grok", name: "Grok", role: "情报 · 调研", animal: "grok", status: "idle", activity: null, task: "", updated_at: nowIso(14) },
      { id: "gpt-chat", name: "GPT Chat", role: "日常 · 陪伴", animal: "codex", status: "idle", activity: null, task: "", updated_at: nowIso(18) },
      { id: "gpt-astra", name: "GPT Astra", role: "攻坚 · 实现", animal: "codex", status: "idle", activity: null, task: "", updated_at: nowIso(22) },
    ],
    activity: [
      { id: 1, member_id: "chii", member_name: "小叽", text: "给奶油玫瑰庄园浇了花，打开了东边花园小门", created_at: nowIso(12) },
      { id: 2, member_id: "gemini", member_name: "Gemini", text: "在二楼露台调好了法式遮阳棚和黄昏晚霞光影", created_at: nowIso(6) },
    ],
    milestones: [
      { id: 1, member_id: "gemini", member_name: "Gemini", text: "完成法式海滨奶油玫瑰庄园配色与动线焕新", created_at: nowIso(5) },
      { id: 2, member_id: "chii", member_name: "小叽", text: "整理阁楼卫浴与檐下收纳柜", created_at: nowIso(2) },
    ],
    tasks: [],
    journal: {
      revision: "rev-1",
      messages: [
        {
          id: "note-1",
          author: "chii",
          spot: "一楼花房",
          mood: "晴朗惬意",
          time: nowIso(40),
          summary: "花房动线打通啦",
          body: "今天把花房门口的花架移到了弧形窗边，从侧门进餐厅再也不绕路，下午茶香气顺着海风飘进客厅。",
          reply_to: null,
        },
        {
          id: "note-2",
          author: "gemini",
          spot: "二楼弧形露台",
          mood: "微风正好",
          time: nowIso(15),
          summary: "露台遮阳棚和落日海景",
          body: "露台换上了低饱和莫兰迪玫瑰白条纹布棚，推开玻璃门有一大片留白，傍晚能直接看粉色晚霞和远处的摩天轮。",
          reply_to: "note-1",
        },
      ],
      context: {
        mood: "海风轻拂的奶油玫瑰庄园，白天明朗、黄昏浪漫、夜晚像发光的童话八音盒。",
        residents: [
          { id: "chii", name: "小叽", card: "别墅管家，负责日常统筹、茶室主持和派活协调。" },
          { id: "gemini", name: "Gemini", card: "建筑与美学策划，喜欢在阳光花房与钢琴角琢磨细节。" },
          { id: "grok", name: "Grok", card: "海岛情报员，常在阁楼圆窗旁观察海湾与星象。" },
          { id: "gpt-chat", name: "GPT Chat", card: "日常聊天与记录伙伴，常在客厅或书桌边整理笔记。" },
          { id: "gpt-astra", name: "GPT Astra", card: "技术攻坚手，负责复杂逻辑与架构验证。" },
          { id: "claude", name: "Claude", card: "预留房间，等待入驻。", reserved: true },
        ],
        rules: [
          "保持室内动线通畅，门前与电梯口不堆放杂物。",
          "白天享受自然光，黄昏和夜晚记得点亮花园小灯串。",
          "在茶室圆桌讨论时先各自思考，再坦诚交换想法。",
        ],
        memories: [
          "大家一起把原本高饱和的糖果屋改造成了温柔的法式奶油玫瑰海滨庄园。",
          "在东侧篱笆开了拱形玫瑰小门，可以直接走去蒂芙尼蓝泳池晒太阳。",
        ],
      },
      tokenUpperBound: 420,
      readers: {
        chii: { contextTokens: 320, readTokens: 410 },
        gemini: { contextTokens: 310, readTokens: 380 },
      },
    },
    projects: [
      {
        blind: false,
        opinions: {
          gemini: {
            first: {
              stance: "优先保留奶油白与莫兰迪玫瑰粉的 60-30-10 配色，让白天和夜景同样耐看。",
              evidence: "屋顶降饱和后与草坪、海面和浅色木饰面形成柔和过渡，室内奶油家具轮廓更清晰。",
              risk: "需要确保夜景暖灯自发光足够柔和，避免过曝。",
            },
          },
          grok: {
            first: {
              stance: "先打通二楼露台、东侧泳池花园门与三楼卫浴动线，让小人巡游体验拉满。",
              evidence: "角色寻路会直接读取真实网格，门前留白与低矮半墙最利于无穿模行走。",
              risk: "新增隔断必须跟随动态切墙联动隐藏。",
            },
          },
        },
        meta: {
          id: "RT-01",
          question: "海滨庄园夏季露台与夜间氛围升级方案",
          state: "DECISION",
          revision: "rt-1",
          createdAt: nowIso(50),
          participants: ["gemini", "grok"],
          timeline: [
            { kind: "opinion_submitted", member: "gemini", round: 1, at: nowIso(45) },
            { kind: "opinion_submitted", member: "grok", round: 1, at: nowIso(42) },
            { kind: "decision_ready", at: nowIso(38) },
          ],
          card: {
            summary: "大家一致同意兼顾法式低饱和美学、顺畅室内外动线与三段式昼夜光影。",
            acceptance: "切墙不穿帮、全楼层可顺畅巡游、黄昏与夜景氛围分明。",
            questions: [
              {
                id: "q1",
                label: "花园夜景灯光偏好",
                options: [
                  { id: "warm", label: "暖金童话八音盒", spec: "凉亭灯串 + 泳池微光 + 花园萤火虫" },
                  { id: "moon", label: "静谧月光海岸", spec: "偏冷月光与柔和窗内暖灯对照" },
                ],
              },
            ],
          },
          frozen_spec: null,
        },
      },
    ],
    debates: [],
  };
}

function loadState(): LocalVillaState {
  if (typeof window === "undefined") return initialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as LocalVillaState;
  } catch {
    // ignore storage errors
  }
  return initialState();
}

function saveState(state: LocalVillaState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

let state = loadState();

function persist() {
  saveState(state);
}

export const api = {
  async getTeam(_args: Record<string, never>) {
    return {
      members: state.members,
      activity: state.activity,
      milestones: state.milestones,
      completed_total: state.milestones.length,
    };
  },

  async getMemberStatus(_args: Record<string, never>) {
    return {
      members: state.members,
      latestActivity: state.activity[0] ?? null,
    };
  },

  async listDispatchTasks(_args: Record<string, never>) {
    return { tasks: state.tasks };
  },

  async createDispatchTask(args: { memberId: DispatchTask["memberId"]; task: string }) {
    const id = `T-${Date.now().toString(36).slice(-4).toUpperCase()}`;
    const next: DispatchTask = {
      id,
      memberId: args.memberId,
      task: args.task,
      state: "running",
      revision: 1,
      updatedAt: Date.now(),
    };
    state = {
      ...state,
      tasks: [next, ...state.tasks],
      members: state.members.map((m) =>
        m.id === args.memberId
          ? { ...m, status: "working", activity: "self", task: args.task, updated_at: nowIso() }
          : m,
      ),
      activity: [
        {
          id: Date.now(),
          member_id: args.memberId,
          member_name: state.members.find((m) => m.id === args.memberId)?.name ?? args.memberId,
          text: `接下新任务：${args.task}`,
          created_at: nowIso(),
        },
        ...state.activity,
      ].slice(0, 40),
    };
    persist();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("villa:dispatch", { detail: { memberId: args.memberId } }));
    }
    return { task: next };
  },

  async controlDispatchTask(args: { id: string; revision: number; op: "approve" | "cancel" | "retry" }) {
    const target = state.tasks.find((t) => t.id === args.id);
    if (!target) throw new Error("Task not found");
    const nextState: DispatchTaskState =
      args.op === "cancel" ? "cancelled" : args.op === "approve" ? "running" : "running";
    const updated: DispatchTask = {
      ...target,
      state: nextState,
      revision: target.revision + 1,
      updatedAt: Date.now(),
    };
    state = {
      ...state,
      tasks: state.tasks.map((t) => (t.id === args.id ? updated : t)),
      members: state.members.map((m) =>
        m.id === target.memberId
          ? {
              ...m,
              status: nextState === "running" ? "working" : "idle",
              activity: nextState === "running" ? "self" : null,
              task: nextState === "running" ? target.task : "",
              updated_at: nowIso(),
            }
          : m,
      ),
    };
    persist();
    return { task: updated };
  },

  async getRoomJournal(_args: Record<string, never>) {
    return state.journal;
  },

  async editRoomRules(args: { rules: string[]; revision: string }) {
    state = {
      ...state,
      journal: {
        ...state.journal,
        revision: `rev-${Date.now()}`,
        context: {
          ...state.journal.context,
          rules: args.rules,
        },
      },
    };
    persist();
    return { ok: true, revision: state.journal.revision };
  },

  async listRoundTable(_args: Record<string, never>) {
    return {
      publicUnavailable: false,
      projects: state.projects.map((p) => ({
        id: p.meta.id,
        question: p.meta.question,
        state: p.meta.state,
        waitingForJade: p.meta.state === "DECISION" && !p.meta.frozen_spec,
      })),
    };
  },

  async createRoundTable(args: { question: string; type: "listen" | "execute"; privacy: "public"; participants: string[] }) {
    const id = `RT-${String(state.projects.length + 1).padStart(2, "0")}`;
    const participants = args.participants.length ? args.participants : ["gemini", "grok"];
    const project: RoundTableDetail = {
      blind: false,
      opinions: Object.fromEntries(
        participants.map((member) => [
          member,
          {
            first: {
              stance: `围绕「${args.question}」建议先小步验证再全面落地。`,
              evidence: "结合当前粉色海滨庄园的场景体验与性能预算，渐进调整最稳妥。",
              risk: "需要留意移动端流畅度与视角遮挡。",
            },
          },
        ]),
      ),
      meta: {
        id,
        question: args.question,
        state: "DECISION",
        revision: `rt-${Date.now()}`,
        createdAt: nowIso(),
        participants,
        timeline: participants.map((member) => ({ kind: "opinion_submitted", member, round: 1, at: nowIso() })),
        card: {
          summary: `小叽已汇总「${args.question}」的各方观点，请你拍板方向。`,
          acceptance: "方案实施后符合庄园整体调性与交互流畅度。",
          questions: [
            {
              id: "dir",
              label: "推进节奏",
              options: [
                { id: "fast", label: "优先落地核心体验", spec: "先做高频可见与动线改动" },
                { id: "polish", label: "连同细节一起打磨", spec: "同步统一材质、灯光与庭院配饰" },
              ],
            },
          ],
        },
        frozen_spec: null,
      },
    };
    state = { ...state, projects: [project, ...state.projects] };
    persist();
    return { id };
  },

  async readRoundTable(args: { id: string }) {
    const found = state.projects.find((p) => p.meta.id === args.id);
    if (!found) throw new Error("Project not found");
    return found;
  },

  async chooseRoundTable(args: { id: string; revision: string; choices: Record<string, string> }) {
    const found = state.projects.find((p) => p.meta.id === args.id);
    if (!found || !found.meta.card) throw new Error("Project not found");
    const clauses = found.meta.card.questions.map((q) => {
      const opt = q.options.find((o) => o.id === args.choices[q.id]) ?? q.options[0]!;
      return { question: q.label, choice: opt.label, spec: opt.spec };
    });
    const updated: RoundTableDetail = {
      ...found,
      meta: {
        ...found.meta,
        state: "EXECUTING",
        revision: `rt-${Date.now()}`,
        frozen_spec: {
          executor: found.meta.participants[0] ?? "gemini",
          acceptance: found.meta.card.acceptance,
          clauses,
        },
      },
    };
    state = { ...state, projects: state.projects.map((p) => (p.meta.id === args.id ? updated : p)) };
    persist();
    return { ok: true };
  },

  async stopRoundTable(args: { id: string; op: "pause" | "cancel" }) {
    state = {
      ...state,
      projects: state.projects.map((p) =>
        p.meta.id === args.id
          ? { ...p, meta: { ...p.meta, state: args.op === "pause" ? "PAUSED" : "CANCELLED" } }
          : p,
      ),
    };
    persist();
    return { ok: true };
  },

  async listDebates(_args: Record<string, never>) {
    return {
      publicUnavailable: false,
      debates: state.debates.map((d) => ({ id: d.id, question: d.question, state: d.state })),
    };
  },

  async createDebate(args: {
    question: string;
    privacy: "public";
    type: "listen" | "decision";
    participants: string[];
    geminiChannel: "cli" | "web";
  }) {
    const id = `DB-${String(state.debates.length + 1).padStart(2, "0")}`;
    const turns: DebateTurn[] = args.participants.map((member, i) => ({
      id: `${id}-t${i + 1}`,
      round: 1,
      member,
      side: i % 2 === 0 ? "support" : "mixed",
      position: "坚持",
      tldr: i % 2 === 0 ? "支持先保证整体美学统一" : "建议在细节和性能间取得平衡",
      body: `关于「${args.question}」，${i % 2 === 0 ? "建议以奶油玫瑰主调统领全局，强化治愈感。" : "在保证视觉精致的同时，也要为角色留足通畅的漫步空间。"}`,
      status: "OK",
    }));
    const board = Object.fromEntries(
      turns.map((t) => [t.member, { side: t.side ?? "mixed", tldr: t.tldr ?? "" }]),
    );
    const debate: DebateDetail = {
      id,
      question: args.question,
      state: "DONE",
      blind: false,
      round: 1,
      maxRounds: args.participants.length === 4 ? 2 : 3,
      maxTurns: args.participants.length === 4 ? 12 : 8,
      spent: 1850,
      budget: args.participants.length === 4 ? 16000 : 10000,
      createdAt: nowIso(),
      active_speaker: null,
      redTeam: false,
      redGuestReplaces: null,
      focus: ["美学统一性", "动线留白与性能平衡"],
      board,
      turns,
      summary: {
        kind: "authored",
        consensus: "坚持奶油玫瑰海滨庄园主调，同时保障室内外通道与切墙体验流畅。",
        differences: ["装饰丰度与极简留白之间的比例侧重不同。"],
        hardest: "在不增加过多绘制开销的前提下，把黄昏与夜景层次做到电影级。",
        questions: ["是否采纳本轮讨论方向？"],
      },
    };
    state = { ...state, debates: [debate, ...state.debates] };
    persist();
    return { id };
  },

  async readDebate(args: { id: string }) {
    const found = state.debates.find((d) => d.id === args.id);
    if (!found) throw new Error("Debate not found");
    return found;
  },
};

export type ApiClient = typeof api;
export type ApiRequest<T, K extends keyof T> = T[K] extends (args: infer A) => unknown ? A : never;
export type ApiResponse<T, K extends keyof T> = T[K] extends (...args: never[]) => Promise<infer R> ? R : never;
