#!/usr/bin/env node
// Render every card in light + dark mode, then write README.md and preview/index.html.
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadConfig, ROOT, utcToIso } from './lib/data.mjs';
import { themeFor } from './lib/theme.mjs';
import { createCard, esc } from './lib/svg.mjs';
import { readPhotoGrid } from './lib/photo.mjs';
import { headerCard } from './lib/cards/header.mjs';
import { aboutCard } from './lib/cards/about.mjs';
import { stackCard } from './lib/cards/stack.mjs';
import { nowCard, resolveNow } from './lib/cards/now.mjs';
import { projectsHeadingCard } from './lib/cards/projects-heading.mjs';
import { projectCard } from './lib/cards/project.mjs';
import { linkCard } from './lib/cards/link.mjs';
import { footerCard } from './lib/cards/footer.mjs';

const CARDS_DIR = path.join(ROOT, 'profile/cards');
const README_PATH = path.join(ROOT, 'README.md');
const PREVIEW_TEMPLATE = path.join(ROOT, 'profile/lib/preview.html');
const PREVIEW_PATH = path.join(ROOT, 'preview/index.html');
const MODES = ['light', 'dark'];

async function main() {
  const now = new Date();
  const today = utcToIso(now);
  const config = await loadConfig();
  const photo = await readPhotoGrid(config.photoCrop, config.photo);

  const projects = Array.isArray(config.projects) ? config.projects : [];
  const links = Array.isArray(config.links) ? config.links : [];
  const entries = config.about?.entries || [];
  const stack = config.stack || [];
  const nowInfo = resolveNow(config);
  const login = config.github?.username || 'github';

  const defs = [];
  const add = (def) => defs.push(def);

  add({
    slug: 'header', group: 'solo', width: 1280, height: 420, render: headerCard,
    args: { config, photo },
    title: `${config.name} — ${config.role}`,
    desc: `Animated header: a 40x40 square-grid portrait beside the name ${config.name.toUpperCase()} built from light-blue contribution-graph squares, with @${login} and ${config.location}.`,
    alt: `${config.name} — ${config.role}. Animated header card: a square-grid portrait beside the name ${config.name.toUpperCase()} built from light-blue contribution-graph squares, with @${login} and ${config.location}.`,
  });

  const firstDate = [...entries].map((e) => e.date).sort()[0] || today;
  const lastDate = [...entries].map((e) => e.date).sort().at(-1) || today;
  add({
    slug: 'about', group: 'solo', width: 1280, height: 340, render: aboutCard,
    args: { config },
    title: 'About — git log',
    desc: `Git log graph with ${entries.length} commits on main, from ${firstDate} to ${lastDate}.`,
    alt: `About card styled as a git log graph: ${entries.length} commits on main, from the first commit on ${firstDate} to the latest on ${lastDate}.`,
  });

  add({
    slug: 'stack', group: 'solo', width: 1280, height: 264, render: stackCard,
    args: { config },
    title: 'Stack — tools in the toolbox',
    desc: `One row of ${stack.length} icon tiles: ${stack.map((s) => s.name).join(', ')}.`,
    alt: `Stack card: ${stack.length} icon tiles in one row — ${stack.map((s) => s.name).join(', ')}.`,
  });

  add({
    slug: 'now', group: 'solo', width: 1280, height: 200, render: nowCard,
    args: { config },
    title: `Now — ${nowInfo.title}`,
    desc: `Short card titled "${nowInfo.title}" with three tiles: ${nowInfo.items.map((item) => `${item.label} — ${item.value}`).join('; ')}.`,
    alt: `Now card — ${nowInfo.title}: ${nowInfo.items.map((item) => `${item.label}: ${item.value}`).join('; ')}.`,
  });

  add({
    slug: 'projects-heading', group: 'solo', width: 1280, height: 148, render: projectsHeadingCard,
    args: { config },
    title: 'Projects — things I\'ve been building',
    desc: `Chapter card introducing ${projects.length} open-source projects.`,
    alt: `Projects chapter card: Things I've been building, introducing ${projects.length} open-source projects.`,
  });

  projects.forEach((project, index) => {
    const tags = (project.tags || []).map((tag) => `#${String(tag).replace(/^#/, '')}`).join(' ');
    add({
      slug: `project-${index + 1}`, group: 'project', width: 630, height: 300, render: projectCard,
      args: { project, index },
      href: project.url || '#',
      title: `${project.name} — project`,
      desc: `${project.description} Language: ${project.language || 'Code'}.${tags ? ` Tags: ${tags}.` : ''}`,
      alt: `${project.name} project card — ${project.language || 'Code'}: ${project.description}${tags ? ` Tags: ${tags}.` : ''}`,
    });
  });

  links.forEach((link, index) => {
    add({
      slug: `link-${index + 1}`, group: 'link', width: 300, height: 132, render: linkCard,
      args: { link, index },
      href: link.url || '#',
      title: `${link.label} — ${link.handle}`,
      desc: `Link button to ${link.handle}.`,
      alt: `${link.label} link button — ${link.handle}.`,
    });
  });

  const command = config.footer?.command || 'git push origin main';
  const done = config.footer?.done || 'Everything up-to-date';
  add({
    slug: 'footer', group: 'solo', width: 1280, height: 176, render: footerCard,
    args: { config },
    title: 'Footer — git push',
    desc: `Terminal line "$ ${command}" above a 48-square progress bar, ending with "${done}".`,
    alt: `Footer card: terminal line "$ ${command}" above a 48-square progress bar, ending with "${done}".`,
  });

  const slugs = new Set(defs.map((d) => d.slug));
  if (slugs.size !== defs.length) throw new Error('Duplicate card slug in render registry');

  // ---- Cards ---------------------------------------------------------------
  await mkdir(CARDS_DIR, { recursive: true });
  const expected = new Set(defs.flatMap((def) => MODES.map((mode) => `${def.slug}-${mode}.svg`)));
  for (const name of await readdir(CARDS_DIR)) {
    if (name.endsWith('.svg') && !expected.has(name)) {
      await unlink(path.join(CARDS_DIR, name));
    }
  }

  const bySlug = new Map(defs.map((def) => [def.slug, def]));
  let written = 0;
  for (const mode of MODES) {
    for (const def of defs) {
      const ctx = createCard({
        slug: def.slug, width: def.width, height: def.height,
        title: def.title, desc: def.desc, theme: themeFor(mode), today,
      });
      const svg = await def.render(ctx, def.args);
      await writeFile(path.join(CARDS_DIR, `${def.slug}-${mode}.svg`), svg, 'utf8');
      written++;
    }
  }

  // ---- README --------------------------------------------------------------
  const picture = (def, width) => [
    '<picture>',
    `  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${def.slug}-dark.svg">`,
    `  <img src="profile/cards/${def.slug}-light.svg" width="${width}" alt="${esc(def.alt)}">`,
    '</picture>',
  ].join('\n');
  const block = (items) => [
    '<p align="center">',
    ...items.map((item) => item.split('\n').map((line) => `  ${line}`).join('\n')),
    '</p>',
  ].join('\n');
  const linked = (def, width) => `<a href="${esc(def.href)}">${picture(def, width)}</a>`;

  const blocks = [];
  const solo = (slug) => {
    if (bySlug.has(slug)) blocks.push(block([picture(bySlug.get(slug), '100%')]));
  };
  solo('header');
  solo('about');
  solo('stack');
  solo('now');
  solo('projects-heading');

  const projectCards = defs.filter((def) => def.group === 'project');
  for (let i = 0; i < projectCards.length; i += 2) {
    blocks.push(block(projectCards.slice(i, i + 2).map((def) => linked(def, '49%'))));
  }
  const linkCards = defs.filter((def) => def.group === 'link');
  for (let i = 0; i < linkCards.length; i += 4) {
    blocks.push(block(linkCards.slice(i, i + 4).map((def) => linked(def, '23%'))));
  }
  solo('footer');

  const readme = [
    '<!-- Generated by profile/render.mjs from profile/config.json. Edit those and re-render instead of editing this file. -->',
    blocks.join('\n\n'),
    '',
  ].join('\n');
  await writeFile(README_PATH, readme, 'utf8');

  // ---- Preview page --------------------------------------------------------
  const template = await readFile(PREVIEW_TEMPLATE, 'utf8');
  const preview = template.replaceAll('%%README_BLOCKS%%', blocks.join('\n\n'));
  await mkdir(path.dirname(PREVIEW_PATH), { recursive: true });
  await writeFile(PREVIEW_PATH, preview, 'utf8');

  console.log(`render: wrote ${written} SVG cards (${defs.length} cards x light/dark) to profile/cards.`);
  console.log('render: wrote README.md and preview/index.html.');
}

main().catch((err) => {
  console.error(`render: ${err?.stack || err?.message || err}`);
  process.exitCode = 1;
});
