import { lookup } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP } from "node:net";
import { AppError } from "../errors";

/**
 * Téléchargement d'une URL saisie par un utilisateur, protégé contre les attaques SSRF :
 * HTTP(S) seulement, ports standards, aucune adresse privée ou locale, redirections revérifiées,
 * taille et durée limitées. La connexion utilise l'adresse IP vérifiée, ce qui empêche un DNS
 * de changer de réponse entre le contrôle et l'appel.
 */
const MAX_REDIRECTS = 3;
const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT_MS = 15_000;

const blockedV4 = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) blockedV4.addSubnet(net, prefix, "ipv4");

// En IPv6, seul l'espace public 2000::/3 est admis, moins les tunnels et la documentation.
const publicV6 = new BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");
const blockedV6 = new BlockList();
for (const [net, prefix] of [["2001::", 32], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]] as const) blockedV6.addSubnet(net, prefix, "ipv6");

export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return !blockedV4.check(address, "ipv4");
  if (family === 6) return publicV6.check(address, "ipv6") && !blockedV6.check(address, "ipv6");
  return false;
}

const PRIVATE = "Cette adresse désigne un réseau privé et ne peut pas être utilisée.";
const hostOf = (url: URL) => url.hostname.replace(/^\[|\]$/g, "");

export function parseCalendarUrl(input: string): URL {
  let url: URL;
  try {
    url = new URL(input.trim().replace(/^webcals?:\/\//i, "https://"));
  } catch {
    throw new AppError("VALIDATION", "Cette adresse n'est pas valide. Elle doit commencer par https://.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new AppError("VALIDATION", "Seules les adresses http:// et https:// sont acceptées.");
  if (url.username || url.password) throw new AppError("VALIDATION", "L'adresse ne doit pas contenir d'identifiants.");
  if (url.port) throw new AppError("VALIDATION", "L'adresse ne doit pas préciser de port.");
  const host = hostOf(url);
  if (isIP(host) ? !isPublicAddress(host) : !host.includes(".") || /\.(localhost|local|internal|home|lan)\.?$/i.test(host)) {
    throw new AppError("VALIDATION", PRIVATE);
  }
  return url;
}

export type Resolver = (hostname: string) => Promise<{ address: string; family: number }[]>;
const defaultResolver: Resolver = (hostname) => lookup(hostname, { all: true });

export async function resolvePublicAddress(url: URL, resolve: Resolver = defaultResolver) {
  const host = hostOf(url);
  const family = isIP(host);
  const addresses = family
    ? [{ address: host, family }]
    : await resolve(host).catch(() => {
        throw new AppError("EXTERNAL", `Le serveur ${host} est introuvable.`);
      });
  if (addresses.length === 0 || addresses.some((a) => !isPublicAddress(a.address))) throw new AppError("VALIDATION", PRIVATE);
  return addresses[0]!;
}

type Reply = { redirect: string } | { body: string };

function requestOnce(url: URL, target: { address: string; family: number }, signal: AbortSignal): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    const req = client.get(
      url,
      {
        signal,
        agent: false,
        headers: { accept: "text/calendar, text/plain;q=0.9", "accept-encoding": "identity", "user-agent": "CalendarSync/1.0" },
        lookup: (_host, options, callback) => (options.all ? callback(null, [target]) : callback(null, target.address, target.family)),
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          resolve({ redirect: res.headers.location });
          return void res.destroy();
        }
        if (status !== 200) {
          reject(new AppError("EXTERNAL", `Le calendrier a répondu avec une erreur (code ${status}). Vérifiez l'adresse copiée.`));
          return void res.destroy();
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_BYTES) {
            reject(new AppError("EXTERNAL", "Le calendrier est anormalement volumineux."));
            res.destroy();
          } else chunks.push(chunk);
        });
        res.on("end", () => resolve({ body: Buffer.concat(chunks).toString("utf8") }));
        res.on("error", reject);
      },
    );
    req.on("error", reject);
  });
}

export async function fetchCalendarText(input: string, resolver?: Resolver): Promise<string> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let url = parseCalendarUrl(input);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const reply = await requestOnce(url, await resolvePublicAddress(url, resolver), signal);
      if ("body" in reply) {
        if (!/^﻿?\s*BEGIN:VCALENDAR/i.test(reply.body)) {
          throw new AppError("EXTERNAL", "L'adresse ne renvoie pas un calendrier iCal (.ics). Vérifiez le lien copié depuis Airbnb.");
        }
        return reply.body.replace(/^﻿/, "");
      }
      url = parseCalendarUrl(new URL(reply.redirect, url).toString());
    }
    throw new AppError("EXTERNAL", "Le calendrier redirige trop de fois.");
  } catch (error) {
    if (error instanceof AppError) throw error;
    // Le message d'origine peut contenir l'URL privée : il n'est pas repris.
    throw new AppError("EXTERNAL", signal.aborted ? "Le calendrier met trop de temps à répondre." : "Impossible de joindre le calendrier.");
  }
}
