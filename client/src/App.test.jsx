import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setStudyTicket } from "./api.js";
import App from "./App.jsx";
import { renderInline } from "./Chat.jsx";
import { resized } from "./Panel.jsx";
import { describeOverrides, overridesFor, PRODUCTION_SETTINGS } from "./Research.jsx";

const VEX = {
  id: "vexcode-vr",
  name: "VEXcode VR",
  needs_class_code: false,
  frame: "https://vex.test/",
};
const ZANY = { id: "zany", name: "ZANY", needs_class_code: true, frame: null };

// A fake API: each route answers from `routes`, and every request is kept in `calls`.
function serve(routes) {
  const calls = [];
  global.fetch = vi.fn(async (url, init = {}) => {
    const u = new URL(url, window.location.origin);
    const body = init.body && !(init.body instanceof FormData) ? JSON.parse(init.body) : undefined;
    calls.push({
      method: init.method || "GET",
      path: u.pathname,
      query: Object.fromEntries(u.searchParams),
      body,
      headers: init.headers || {},
    });
    const key = `${init.method || "GET"} ${u.pathname}`;
    if (init.body instanceof FormData) calls.at(-1).form = init.body;
    const answer = typeof routes[key] === "function" ? routes[key](body, u) : routes[key];
    const [status, data] = answer ?? [404, { detail: "Not found" }];
    return { ok: status < 300, status, json: async () => data };
  });
  return calls;
}

const signedIn = (overrides = {}) => ({
  environment: "vexcode-vr",
  student_id: "S01",
  class_code: null,
  frame: "https://vex.test/",
  session_id: "abc",
  playground: "GO-Mars",
  messages: [],
  ...overrides,
});

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  vi.stubGlobal("crypto", { randomUUID: () => Math.random().toString(36).slice(2) });
});
afterEach(() => vi.unstubAllGlobals());

describe("the agent page", () => {
  it("starts with a tapped question, says what it sees, and offers a note after a thumb", async () => {
    const calls = serve({
      "GET /v1/ping": [200, { ok: true }],
      "GET /v1/environments": [200, { environments: [VEX] }],
      "GET /v1/vexcode-vr/students/S01": [200, signedIn()],
      "PUT /v1/vexcode-vr/students/S01/settings": [204, null],
      "POST /v1/vexcode-vr/students/S01/turns": [
        200,
        { session_id: "abc", reply: { response_id: "r1", body: "Drive forward first." } },
      ],
      "POST /v1/vexcode-vr/students/S01/ratings": [204, null],
    });
    const user = userEvent.setup();
    render(<App />);
    await user.type(await screen.findByLabelText("Student ID"), "S01");
    await user.click(screen.getByRole("button", { name: /Start chat/ }));

    await user.click(await screen.findByRole("button", { name: "What should I do first?" }));
    await screen.findByText("Drive forward first.");
    expect(calls.find((c) => c.path.endsWith("/turns")).body.message).toBe(
      "What should I do first?",
    );
    expect(screen.queryByRole("button", { name: "What should I do first?" })).toBeNull();

    expect(screen.queryByRole("button", { name: "Add a note" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "This didn't help" }));
    expect(await screen.findByRole("button", { name: "Add a note" })).toBeInTheDocument();
  });

  it("signs in, frames the environment and answers a question", async () => {
    const calls = serve({
      "GET /v1/ping": [200, { ok: true }],
      "GET /v1/environments": [200, { environments: [VEX] }],
      "GET /v1/vexcode-vr/students/S01": [200, signedIn()],
      "PUT /v1/vexcode-vr/students/S01/settings": [204, null],
      "POST /v1/vexcode-vr/students/S01/turns": [
        200,
        {
          session_id: "abc",
          reply: { response_id: "r1", body: "Your `drive` block is loose." },
          session_tokens: { used: 10, limit: 100 },
        },
      ],
      "POST /v1/vexcode-vr/students/S01/ratings": [204, null],
    });
    const user = userEvent.setup();
    render(<App />);

    await user.type(await screen.findByLabelText("Student ID"), "S01");
    await user.click(screen.getByRole("button", { name: /Start chat/ }));
    expect(await screen.findByTitle("VEXcode VR")).toHaveAttribute("src", "https://vex.test/");

    await user.type(screen.getByLabelText("Message"), "why won't it move{Enter}");
    expect(await screen.findByText("drive")).toHaveClass("block-name");
    expect(calls.find((c) => c.path.endsWith("/turns")).body).toEqual({
      message: "why won't it move",
      overrides: null,
      speak: false,
    });
    expect(JSON.parse(sessionStorage.getItem("agent:student")).studentId).toBe("S01");

    await user.click(screen.getByRole("button", { name: "This helped" }));
    await screen.findByText("Thanks!");
    expect(calls.find((c) => c.path.endsWith("/ratings")).body).toEqual({
      response_id: "r1",
      thumb: "up",
      comment: null,
    });
  });

  it("asks ZANY students for their class and frames ZANY only once they sign in", async () => {
    const calls = serve({
      "GET /v1/environments": [200, { environments: [VEX, ZANY] }],
      "GET /v1/zany/students/S01": [
        200,
        signedIn({
          environment: "zany",
          class_code: "room-4",
          frame: "https://vr.test/?class=room-4&student=S01",
        }),
      ],
    });
    window.history.replaceState(null, "", "/?env=zany&class=room-4&student=S01");
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByLabelText("Class code")).toHaveValue("room-4");
    expect(screen.getByText("Your coding space opens here once you sign in.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Start chat/ }));
    expect(await screen.findByTitle("ZANY")).toHaveAttribute(
      "src",
      "https://vr.test/?class=room-4&student=S01",
    );
    expect(calls.find((c) => c.path === "/v1/zany/students/S01").query.class_code).toBe("room-4");
  });

  it("brings the chat back on reload", async () => {
    sessionStorage.setItem(
      "agent:student",
      JSON.stringify({ environment: "vexcode-vr", studentId: "S01", classCode: "" }),
    );
    serve({
      "GET /v1/environments": [200, { environments: [VEX] }],
      "GET /v1/vexcode-vr/students/S01": [
        200,
        signedIn({
          messages: [
            {
              id: 1,
              role: "student",
              origin: "reactive",
              body: "help",
              response_id: null,
              thumb: null,
            },
            {
              id: 2,
              role: "agent",
              origin: "proactive",
              body: "Still there?",
              response_id: "r2",
              thumb: null,
            },
          ],
        }),
      ],
    });
    render(<App />);
    expect(await screen.findByText("Still there?")).toBeInTheDocument();
    expect(screen.getByText("Checking in")).toBeInTheDocument();
  });

  it("says plainly when the session is out of tokens", async () => {
    sessionStorage.setItem(
      "agent:student",
      JSON.stringify({ environment: "vexcode-vr", studentId: "S01", classCode: "" }),
    );
    serve({
      "GET /v1/environments": [200, { environments: [VEX] }],
      "GET /v1/vexcode-vr/students/S01": [200, signedIn()],
      "POST /v1/vexcode-vr/students/S01/turns": [
        429,
        { detail: "This session has used its tokens." },
      ],
    });
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Help" }));
    expect(await screen.findByText("This session has used its tokens.")).toBeInTheDocument();
  });

  it("shows the bot check when the API asks for it", async () => {
    serve({ "GET /v1/environments": [403, { error: "turnstile_required" }] });
    const seen = vi.fn();
    window.addEventListener("turnstile:required", seen);
    render(<App />);
    await waitFor(() => expect(seen).toHaveBeenCalled());
    window.removeEventListener("turnstile:required", seen);
  });
});

describe("pieces", () => {
  it("renders block names, bold and emphasis", () => {
    const parts = renderInline("Use `turn` then **stop** *now*.");
    expect(parts.map((p) => (typeof p === "string" ? p : p.type))).toEqual([
      "Use ",
      "code",
      " then ",
      "strong",
      " ",
      "em",
      ".",
    ]);
  });

  it("sends only the settings that differ from production", () => {
    const config = { defaults: { model: "qwen" }, prompt_template: "T" };
    expect(overridesFor(PRODUCTION_SETTINGS, config)).toBeNull();
    expect(
      overridesFor({ ...PRODUCTION_SETTINGS, model: "qwen", promptTemplate: "T" }, config),
    ).toBeNull();
    const custom = overridesFor(
      { ...PRODUCTION_SETTINGS, model: "gemma", temperature: 0, trimReply: false },
      config,
    );
    expect(custom).toEqual({ model: "gemma", temperature: 0, trim_reply: false });
    expect(describeOverrides(custom)).toBe("gemma, temperature 0, no trim");
  });

  it("resizes from a corner without going below the minimum or off screen", () => {
    const start = { x: 500, y: 200, width: 420, height: 600 };
    const viewport = { width: 1000, height: 900 };
    expect(resized(start, "nw", -100, -50, viewport)).toEqual({
      x: 400,
      y: 150,
      width: 520,
      height: 650,
    });
    expect(resized(start, "se", -500, 0, viewport).width).toBe(360);
    expect(resized(start, "se", 500, 500, viewport)).toEqual({
      x: 500,
      y: 200,
      width: 488,
      height: 688,
    });
  });
});

// A check-in as the server's stream sends it.
const checkinFrom = (id, body) => ({
  id,
  role: "agent",
  origin: "proactive",
  body,
  response_id: `r${id}`,
  trigger_type: null,
  thumb: null,
});

describe("check-ins", () => {
  it("shows a check-in the moment the server sends it, once", async () => {
    const sources = [];
    vi.stubGlobal(
      "EventSource",
      class {
        constructor(url) {
          this.url = String(url);
          this.listeners = {};
          sources.push(this);
        }
        addEventListener(name, listener) {
          this.listeners[name] = listener;
        }
        close() {
          this.closed = true;
        }
        send(data) {
          this.listeners.checkin({ data: JSON.stringify(data) });
        }
      },
    );
    sessionStorage.setItem(
      "agent:student",
      JSON.stringify({ environment: "zany", studentId: "S01", classCode: "room-4" }),
    );
    serve({
      "GET /v1/environments": [200, { environments: [VEX, ZANY] }],
      "GET /v1/zany/students/S01": [200, signedIn({ environment: "zany", class_code: "room-4" })],
    });
    render(<App />);
    await screen.findByRole("region", { name: "Getting started" });
    expect(sources[0].url).toContain("/v1/zany/students/S01/stream?class_code=room-4");

    const checkin = { ...checkinFrom(7, "Still there?"), trigger_type: "inactive" };
    act(() => sources[0].send(checkin));
    act(() => sources[0].send(checkin));
    expect(await screen.findAllByText("Still there?")).toHaveLength(1);
    expect(screen.getByText("Checking in")).toBeInTheDocument();
  });

  it("slides a check-in out of the tab while the chat is tucked away", async () => {
    const sources = [];
    vi.stubGlobal(
      "EventSource",
      class {
        constructor() {
          this.listeners = {};
          sources.push(this);
        }
        addEventListener(name, listener) {
          this.listeners[name] = listener;
        }
        close() {}
        send(data) {
          this.listeners.checkin({ data: JSON.stringify(data) });
        }
      },
    );
    sessionStorage.setItem(
      "agent:student",
      JSON.stringify({ environment: "vexcode-vr", studentId: "S01", classCode: "" }),
    );
    serve({
      "GET /v1/environments": [200, { environments: [VEX] }],
      "GET /v1/vexcode-vr/students/S01": [200, signedIn()],
    });
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("region", { name: "Getting started" });

    await user.click(screen.getByRole("button", { name: "Tuck the INVITE Agent away" }));
    expect(screen.queryByRole("region", { name: "INVITE Agent chat" })).toBeNull();
    act(() => sources[0].send(checkinFrom(8, "Which piece first?")));
    const note = await screen.findByRole("region", { name: "The INVITE Agent is checking in" });
    expect(note).toHaveTextContent("Which piece first?");
    expect(
      screen.getByRole("button", { name: "Open the INVITE Agent, 1 new" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reply" }));
    expect(await screen.findByRole("region", { name: "INVITE Agent chat" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "The INVITE Agent is checking in" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Tuck the INVITE Agent away" }));
    act(() => sources[0].send(checkinFrom(9, "Try a turn block.")));
    await screen.findByRole("region", { name: "The INVITE Agent is checking in" });
    await user.click(screen.getByRole("button", { name: "Later" }));
    expect(screen.queryByRole("region", { name: "The INVITE Agent is checking in" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Open the INVITE Agent, 1 new" }),
    ).toBeInTheDocument();
  });
});

describe("the tutor's voice", () => {
  const student = { environment: "vexcode-vr", studentId: "S01", classCode: "" };
  const reply = {
    session_id: "abc",
    reply: { response_id: "r1", body: "Try it. Then run.", speech: ["Try it.", "Then run."] },
  };

  it("asks the server to start the speech, unless the tutor is muted", async () => {
    sessionStorage.setItem("agent:student", JSON.stringify(student));
    const calls = serve({
      "GET /v1/environments": [200, { environments: [VEX], voice: false }],
      "GET /avatar/build/build.json": [200, { version: "v1" }],
      "GET /v1/vexcode-vr/students/S01": [200, signedIn()],
      "POST /v1/vexcode-vr/students/S01/turns": [200, reply],
    });
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByTitle("INVITE Agent tutor")).toHaveAttribute(
      "src",
      "/avatar/?framing=1",
    );
    await user.click(await screen.findByRole("button", { name: "Help" }));
    await screen.findByText("Try it. Then run.");
    expect(calls.filter((c) => c.path.endsWith("/turns")).at(-1).body.speak).toBe(true);

    await user.click(screen.getByRole("button", { name: "Mute the tutor" }));
    await user.click(screen.getByRole("button", { name: "Help" }));
    await waitFor(() => expect(calls.filter((c) => c.path.endsWith("/turns"))).toHaveLength(2));
    expect(calls.filter((c) => c.path.endsWith("/turns")).at(-1).body.speak).toBe(false);
    expect(localStorage.getItem("agent:muted")).toBe("true");
  });

  it("hides the tutor on request, stops asking for speech, and remembers it", async () => {
    sessionStorage.setItem("agent:student", JSON.stringify(student));
    const calls = serve({
      "GET /v1/environments": [200, { environments: [VEX], voice: false }],
      "GET /avatar/build/build.json": [200, { version: "v1" }],
      "GET /v1/vexcode-vr/students/S01": [200, signedIn()],
      "POST /v1/vexcode-vr/students/S01/turns": [200, reply],
    });
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Hide the tutor" }));
    expect(screen.queryByRole("button", { name: "Mute the tutor" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Help" }));
    await screen.findByText("Try it. Then run.");
    expect(calls.find((c) => c.path.endsWith("/turns")).body.speak).toBe(false);
    expect(localStorage.getItem("agent:tutor")).toBe("false");
    expect(screen.getByRole("button", { name: "Show the tutor" })).toBeInTheDocument();
  });

  it("shows no tutor when no build is installed", async () => {
    sessionStorage.setItem("agent:student", JSON.stringify(student));
    serve({
      "GET /v1/environments": [200, { environments: [VEX], voice: false }],
      "GET /v1/vexcode-vr/students/S01": [200, signedIn()],
    });
    render(<App />);
    await screen.findByRole("button", { name: "Help" });
    expect(screen.queryByTitle("INVITE Agent tutor")).toBeNull();
    expect(screen.queryByRole("button", { name: "Mute the tutor" })).toBeNull();
  });

  it("asks a spoken question as the text the tutor heard", async () => {
    sessionStorage.setItem("agent:student", JSON.stringify(student));
    let recorder;
    vi.stubGlobal(
      "MediaRecorder",
      class {
        constructor() {
          recorder = this;
          this.state = "inactive";
          this.mimeType = "audio/webm";
        }
        start() {
          this.state = "recording";
        }
        stop() {
          this.state = "inactive";
          this.ondataavailable({ data: new Blob(["opus"]) });
          this.onstop();
        }
      },
    );
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) },
    });
    const calls = serve({
      "GET /v1/environments": [200, { environments: [VEX], voice: true }],
      "GET /v1/vexcode-vr/students/S01": [200, signedIn()],
      "POST /v1/vexcode-vr/students/S01/transcriptions": [200, { text: "where is the lab" }],
      "POST /v1/vexcode-vr/students/S01/turns": [200, reply],
    });
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole("button", { name: "Ask out loud" }));
    await waitFor(() => expect(recorder.state).toBe("recording"));
    await user.click(screen.getByRole("button", { name: /Stop and send/ }));
    expect(await screen.findByText("where is the lab")).toBeInTheDocument();
    expect(calls.find((c) => c.path.endsWith("/transcriptions")).form.get("audio")).toBeInstanceOf(
      Blob,
    );
    expect(calls.find((c) => c.path.endsWith("/turns")).body.message).toBe("where is the lab");
    delete navigator.mediaDevices;
  });
});

describe("the walkthrough and research mode", () => {
  const student = { environment: "vexcode-vr", studentId: "S01", classCode: "" };

  it("tells a VEXcode VR student to log in with the same ID, and ticks it off once it sees code", async () => {
    sessionStorage.setItem("agent:student", JSON.stringify(student));
    let seen = false;
    serve({
      "GET /v1/environments": [200, { environments: [VEX], voice: false }],
      "GET /v1/vexcode-vr/students/S01": () => [
        200,
        signedIn(seen ? {} : { session_id: null, playground: null }),
      ],
    });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      render(<App />);
      const guide = await screen.findByRole("region", { name: "Getting started" });
      expect(guide).toHaveTextContent("log in with your class code and the same Student ID, S01");
      expect(screen.queryByText("Done.")).toBeNull();
      seen = true;
      await act(() => vi.advanceTimersByTimeAsync(10000));
      expect(await screen.findAllByText("Done.")).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the Research view from students, and opens on it at /research", async () => {
    sessionStorage.setItem("agent:student", JSON.stringify(student));
    const routes = {
      "GET /v1/environments": [200, { environments: [VEX], voice: false }],
      "GET /v1/vexcode-vr/students/S01": [200, signedIn()],
    };
    serve(routes);
    const first = render(<App />);
    await screen.findByRole("button", { name: "Help" });
    expect(screen.queryByText("Research")).toBeNull();
    first.unmount();

    window.history.replaceState(null, "", "/research");
    serve({ ...routes, "GET /v1/research/config": [500, { detail: "not needed here" }] });
    render(<App />);
    expect(await screen.findByText("Research")).toBeInTheDocument();
    expect(await screen.findByText("Couldn't load the agent settings")).toBeInTheDocument();
  });

  it("says the reply is still coming when it is slow", async () => {
    sessionStorage.setItem("agent:student", JSON.stringify(student));
    serve({
      "GET /v1/environments": [200, { environments: [VEX], voice: false }],
      "GET /v1/vexcode-vr/students/S01": [200, signedIn()],
    });
    const realFetch = global.fetch;
    global.fetch = vi.fn((url, init) =>
      String(url).includes("/turns") ? new Promise(() => {}) : realFetch(url, init),
    );
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      render(<App />);
      const help = await screen.findByRole("button", { name: "Help" });
      act(() => help.click());
      expect(await screen.findByText("Thinking…")).toBeInTheDocument();
      await act(() => vi.advanceTimersByTimeAsync(6000));
      expect(screen.getByText("Still thinking. This one is taking a moment…")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("inside an ATLAS study", () => {
  const payload = {
    study: "STUDY-0001",
    code: "DEMO",
    participant: "T01",
    session: "STU-SESS-0001",
    exp: 9e9,
  };
  const ticket = `${btoa(JSON.stringify(payload)).replace(/=+$/, "")}.abc123`;
  const play = "https://zany.inviteai.org/play/?session=STU-SESS-0001";
  afterEach(() => {
    setStudyTicket(null);
    sessionStorage.clear();
  });

  it("signs in the student ATLAS names and frames their study session", async () => {
    window.history.replaceState(null, "", `/study#ticket=${ticket}`);
    const calls = serve({
      "GET /v1/environments": [200, { environments: [VEX, ZANY] }],
      "GET /v1/zany-study/students/T01": [
        200,
        signedIn({
          environment: "zany-study",
          student_id: "T01",
          class_code: "DEMO",
          frame: play,
          playground: "Castle Crasher+",
        }),
      ],
      "PUT /v1/zany-study/students/T01/settings": [204, null],
    });
    render(<App />);

    expect(await screen.findByTitle("ZANY")).toHaveAttribute("src", play);
    const signIn = calls.find((c) => c.path === "/v1/zany-study/students/T01");
    expect(signIn.query.class_code).toBe("DEMO");
    expect(signIn.headers["X-Study-Ticket"]).toBe(ticket);
    expect(calls.find((c) => c.path === "/v1/environments").headers["X-Study-Ticket"]).toBe(ticket);
    expect(screen.queryByRole("button", { name: "Sign out" })).toBeNull();
    expect(screen.queryByLabelText("Student ID")).toBeNull();
    expect(sessionStorage.getItem("agent:student")).toBeNull();
  });

  it("says where to open it from when there is no ticket", async () => {
    window.history.replaceState(null, "", "/study");
    serve({ "GET /v1/environments": [200, { environments: [VEX, ZANY] }] });
    render(<App />);
    expect(await screen.findByText("Open the agent from your study page.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Student ID")).toBeNull();
  });
});

it("uses a separate ZANY identity, Gemma and the Castle prompt only on the test link", async () => {
  const student = { environment: "vexcode-vr", studentId: "S01", classCode: "" };
  const settings = JSON.stringify({ model: "some-other-model" });
  sessionStorage.setItem("agent:student", JSON.stringify(student));
  localStorage.setItem("agent:settings", settings);
  const calls = serve({
    "GET /v1/environments": [200, { environments: [VEX, ZANY] }],
    "GET /v1/zany/students/Test01": [
      200,
      signedIn({ environment: "zany", student_id: "Test01", playground: "Castle Crasher+" }),
    ],
    "PUT /v1/zany/students/Test01/settings": [204, null],
    "POST /v1/zany/students/Test01/turns": [
      200,
      {
        session_id: "abc",
        reply: { body: "Watch the turn.", model: "gemma-4-31b-it", prompt: "Experiment" },
      },
    ],
    "GET /v1/vexcode-vr/students/S01": [200, signedIn()],
  });
  window.history.replaceState(null, "", "/research?preset=castle-gemma");
  const user = userEvent.setup();
  const first = render(<App />);
  await user.click(await screen.findByRole("button", { name: "Start Castle test" }));
  await user.type(await screen.findByLabelText("Message"), "Why did it turn?{Enter}");
  await screen.findByText("Watch the turn.");
  const turn = calls.find((c) => c.path.endsWith("/turns"));
  expect(turn.query.class_code).toMatch(/^gemma-/);
  expect(turn.body.overrides.model).toBe("gemma-4-31b-it");
  expect(turn.body.overrides.prompt_template).toContain("{castle_context}");
  expect(calls.find((c) => c.path.endsWith("/settings")).body.overrides).toEqual(
    turn.body.overrides,
  );
  expect(calls.find((c) => c.path.endsWith("Test01")).query.chat).toBe("research");
  await user.click(screen.getByRole("button", { name: "Sign out" }));
  expect(localStorage.getItem("agent:settings")).toBe(settings);
  expect(JSON.parse(sessionStorage.getItem("agent:student"))).toEqual(student);
  first.unmount();
  window.history.replaceState(null, "", "/?preset=castle-gemma");
  render(<App />);
  await screen.findByLabelText("Message");
  expect(calls.find((c) => c.path.endsWith("S01")).query.chat).toBe("student");
  expect(calls.filter((c) => c.path.endsWith("/settings")).at(-1).body.overrides).toBeNull();
});
