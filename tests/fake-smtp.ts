/** A mail server for tests: accepts every message and keeps it in memory. */
import { createServer } from "node:net";

export interface FakeSmtp {
  port: number;
  /** Raw messages, headers included, with the transfer encoding undone. */
  messages: string[];
  close: () => Promise<void>;
}

const decode = (raw: string) =>
  Buffer.from(raw.replace(/=\r?\n/g, "").replace(/=([0-9A-F]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16))), "latin1").toString("utf8");

export function startFakeSmtp(port = 0): Promise<FakeSmtp> {
  const messages: string[] = [];
  const server = createServer((socket) => {
    let buffer = "";
    let data: string | null = null;
    socket.setEncoding("latin1");
    socket.write("220 test\r\n");
    socket.on("error", () => {});
    socket.on("data", (chunk) => {
      buffer += chunk;
      for (let end = buffer.indexOf("\r\n"); end !== -1; end = buffer.indexOf("\r\n")) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (data !== null) {
          if (line === ".") {
            messages.push(decode(data));
            data = null;
            socket.write("250 ok\r\n");
          } else data += `${line.replace(/^\./, "")}\r\n`;
        } else if (/^DATA/i.test(line)) {
          data = "";
          socket.write("354 go\r\n");
        } else if (/^QUIT/i.test(line)) socket.end("221 bye\r\n");
        else socket.write("250 ok\r\n");
      }
    });
  });
  return new Promise((resolve) =>
    server.listen(port, "127.0.0.1", () =>
      resolve({
        port: (server.address() as { port: number }).port,
        messages,
        close: () => new Promise<void>((done) => server.close(() => done())),
      }),
    ),
  );
}

/** Mail is sent in the background, so tests wait for it. */
export async function nextMessage(smtp: FakeSmtp, count: number, timeout = 8000): Promise<string> {
  const until = Date.now() + timeout;
  while (smtp.messages.length < count) {
    if (Date.now() > until) throw new Error(`no message number ${count} arrived`);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  return smtp.messages[count - 1];
}
