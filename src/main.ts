import { academicPartners, advisors, mentors, sponsors, team } from "./data";
import type { Partner, Person } from "./data";
import { initRoad } from "./road";

// Tiny helper: create an element with a class and optional text.
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function openInNewTab(a: HTMLAnchorElement, href: string): void {
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
}

// Button label for each optional link of a Person (shown in this order).
const SOCIAL_LABELS = [
  ["linkedin", "LinkedIn"],
  ["github", "GitHub"],
  ["scholar", "Scholar"],
] as const;

function personCard(person: Person): HTMLElement {
  const card = el("article", "card");
  const avatar = el("div", "avatar", person.name.charAt(0));
  if (person.photo) {
    const img = el("img");
    img.src = person.photo;
    img.alt = person.name;
    // Missing photo file: keep the initial letter instead.
    img.onload = () => avatar.replaceChildren(img);
    img.onerror = () => img.remove();
  }
  card.append(
    avatar,
    el("h3", undefined, person.name),
    el("p", undefined, person.role),
  );

  const links = SOCIAL_LABELS.filter(([key]) => person[key]);
  if (links.length > 0) {
    const social = el("div", "social");
    for (const [key, label] of links) {
      const a = el("a", "social-link", label);
      openInNewTab(a, person[key]!);
      social.append(a);
    }
    card.append(social);
  }
  return card;
}

function partnerCard(partner: Partner): HTMLElement {
  const card = partner.url ? el("a", "logo-card") : el("div", "logo-card");
  if (card instanceof HTMLAnchorElement && partner.url) openInNewTab(card, partner.url);

  const img = el("img");
  img.src = partner.logo;
  img.alt = partner.name;
  // Missing logo file: fall back to the partner's name as text.
  img.addEventListener("error", () => {
    img.remove();
    card.textContent = partner.name;
  });

  card.append(img);
  return card;
}

function fill(containerId: string, cards: HTMLElement[]): void {
  document.getElementById(containerId)?.replaceChildren(...cards);
}

fill("team-grid", team.map(personCard));
fill("advisors-grid", advisors.map(personCard));
fill("mentors-grid", mentors.map(personCard));
fill("partners-grid", academicPartners.map(partnerCard));
fill("sponsors-grid", sponsors.map(partnerCard));

initRoad();
