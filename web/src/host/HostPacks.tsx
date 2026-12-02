import { useEffect, useState } from "react";
import { CHAIN_LENGTH, type ChainPack, type HostSnapshot, type Screen } from "shared";
import type { Socket } from "socket.io-client";
import { sendCommand } from "../socket";

const ROUNDS: Screen[] = ["round1", "round2", "round3", "suddendeath", "final"];

type Props = {
  snapshot: HostSnapshot;
  writable: boolean;
  socket: Socket;
};

function emptyLink() {
  return { question: "", answer: "", hint: "" };
}

function emptyPack(index: number): ChainPack {
  return {
    id: `pack-${index + 1}`,
    round: "round1",
    links: Array.from({ length: CHAIN_LENGTH }, emptyLink),
  };
}

export function HostPacks({ snapshot, writable, socket }: Props) {
  const serverPacks = snapshot.host.packs;
  const [packs, setPacks] = useState<ChainPack[]>(serverPacks);
  const [selected, setSelected] = useState(0);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) setPacks(serverPacks);
  }, [serverPacks, dirty]);

  const pack = packs[selected] ?? packs[0];

  const updatePack = (next: ChainPack) => {
    setDirty(true);
    setPacks((all) => all.map((p, i) => (i === selected ? next : p)));
  };

  const updateLink = (index: number, field: "question" | "answer" | "hint", value: string) => {
    if (!pack) return;
    const links = pack.links.map((link, i) => (i === index ? { ...link, [field]: value } : link));
    updatePack({ ...pack, links });
  };

  return (
    <details className="packs">
      <summary>
        Paketler · {packs.length} zincir{dirty ? " · kaydedilmedi" : ""}
      </summary>
      <div className="pack-toolbar">
        <select
          value={selected}
          disabled={!packs.length}
          onChange={(e) => setSelected(Number(e.target.value))}
        >
          {packs.map((p, i) => (
            <option key={`${p.id}-${i}`} value={i}>
              {p.round} · {p.id}
            </option>
          ))}
        </select>
        <button
          className="ghost"
          disabled={!writable}
          onClick={() => {
            setDirty(true);
            setPacks((all) => [...all, emptyPack(all.length)]);
            setSelected(packs.length);
          }}
        >
          Zincir ekle
        </button>
        <button
          className="ghost"
          disabled={!writable || !pack}
          onClick={() => {
            setDirty(true);
            setPacks((all) => all.filter((_, i) => i !== selected));
            setSelected(0);
          }}
        >
          Sil
        </button>
        <button
          className="primary"
          disabled={!writable || !dirty}
          onClick={() => {
            sendCommand(socket, { type: "loadPacks", packs });
            setDirty(false);
          }}
        >
          Sahneye yükle
        </button>
        <button
          className="ghost"
          disabled={!writable}
          onClick={() => {
            sendCommand(socket, { type: "reloadPacks" });
            setDirty(false);
          }}
        >
          Diskten al
        </button>
      </div>
      {pack ? (
        <>
          <div className="pack-meta">
            <input
              value={pack.id}
              disabled={!writable}
              onChange={(e) => updatePack({ ...pack, id: e.target.value })}
            />
            <select
              value={pack.round}
              disabled={!writable}
              onChange={(e) => updatePack({ ...pack, round: e.target.value as Screen })}
            >
              {ROUNDS.map((round) => (
                <option key={round} value={round}>
                  {round}
                </option>
              ))}
            </select>
          </div>
          <div className="pack-links">
            {pack.links.map((link, i) => (
              <div key={i} className="pack-link">
                <span>{i + 1}</span>
                <input
                  value={link.question}
                  disabled={!writable}
                  placeholder="Soru"
                  onChange={(e) => updateLink(i, "question", e.target.value)}
                />
                <input
                  value={link.answer}
                  disabled={!writable}
                  placeholder="Cevap"
                  onChange={(e) => updateLink(i, "answer", e.target.value)}
                />
                <input
                  value={link.hint ?? ""}
                  disabled={!writable}
                  placeholder="İpucu"
                  onChange={(e) => updateLink(i, "hint", e.target.value)}
                />
              </div>
            ))}
          </div>
        </>
      ) : (
        <p className="host-next">Paket yok.</p>
      )}
    </details>
  );
}
