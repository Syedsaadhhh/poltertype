import {
  DOWNLOAD_NAME,
  FIELDS,
  INTENDED_MAP,
  LABEL_KEYS,
  ORIGINAL_MAP,
  fieldFor,
  mapsEqual,
  type AssociationMap,
  type InputId,
  type LabelKey,
} from './fixture';
import { compare, describeTarget, statusText } from './comparison';
import { buildStarterHtml, triggerDownload } from './exporter';
import { MISMATCH_MESSAGE, checkConsistency, readRendered, type PreviewRefs, type Rendered } from './guard';
import type { Checkpoint } from './record';
import { disconnectEmail, reconnect, restore } from './state';
import { getStorage, load, recoveryMessage, save } from './store';
import { SPECIMENS, specimen, type SpecimenId } from './specimens';
import { TwinIdsSpecimen } from './twin-ids';
import { WiringXray, type XraySpecimen } from './xray';

export const DOWNLOAD_BLOCKED_MESSAGE = 'Reconnect both labels to enable download';
export const NOT_SAVED_MESSAGE = 'Draft was not saved. This browser refused the storage write; your current draft is still on screen.';
export const RESTORED_MESSAGE = 'Restored from checkpoint; not saved yet';

type ViewState = {
  /** The one validated Draft. Preview, comparison, availability and export derive from it. */
  draft: AssociationMap;
  savedDraft: AssociationMap | null;
  savedTimestamp: string | null;
  checkpoint: Checkpoint | null;
  revealed: boolean;
};

function byId<T extends Element>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el as unknown as T;
}

export function startApp(): void {
  const preview = byId<HTMLDivElement>('preview');
  const specimenStage = byId<HTMLElement>('specimen-stage');
  const specimenSelector = byId<HTMLElement>('specimen-selector');
  const specimenKicker = byId<HTMLElement>('specimen-kicker');
  const specimenPromise = byId<HTMLElement>('specimen-promise');
  const accessionNumber = byId<HTMLElement>('accession-number');
  const previewHeading = byId<HTMLElement>('preview-heading');
  const specimenIdLine = byId<HTMLElement>('specimen-id');
  const specimenInstruction = byId<HTMLElement>('specimen-instruction');
  const specimenState = byId<HTMLElement>('specimen-state');
  const comparisonSection = byId<HTMLElement>('comparison-section');
  const savedInfo = byId<HTMLElement>('saved-info');
  const scopeLines = Array.from(document.querySelectorAll<HTMLElement>('.scope p'));
  const buttons = {
    reveal: byId<HTMLButtonElement>('reveal'),
    reconnect: byId<HTMLButtonElement>('reconnect'),
    disconnect: byId<HTMLButtonElement>('disconnect'),
    save: byId<HTMLButtonElement>('save'),
    restore: byId<HTMLButtonElement>('restore'),
    download: byId<HTMLButtonElement>('download'),
    repairTwin: byId<HTMLButtonElement>('repair-twin'),
    downloadTwin: byId<HTMLButtonElement>('download-twin'),
  };
  const status = byId<HTMLParagraphElement>('status');
  const guardMessage = byId<HTMLParagraphElement>('guard-message');
  const downloadNote = byId<HTMLParagraphElement>('download-note');
  const savedAt = byId<HTMLElement>('saved-at');
  const checkpointAt = byId<HTMLElement>('checkpoint-at');
  const revealedPanel = byId<HTMLElement>('revealed-panel');
  const revealedList = byId<HTMLUListElement>('revealed');
  const wireSvg = byId<SVGSVGElement>('wire-svg');
  const wireCards = byId<HTMLElement>('wire-cards');
  const labelEvidence = byId<HTMLElement>('label-evidence');
  const xrayWarning = byId<HTMLElement>('xray-warning');
  const nativeStatusLine = byId<HTMLElement>('native-status-line');
  const comparisonMessage = byId<HTMLParagraphElement>('comparison-message');
  const comparisonTable = byId<HTMLTableElement>('comparison');
  const comparisonBody = comparisonTable.tBodies[0]!;

  // Create the Preview once from the shared field definitions and keep the element objects.
  const labels = {} as Record<LabelKey, HTMLLabelElement>;
  const inputs = {} as Record<InputId, HTMLInputElement>;
  for (const [index, field] of FIELDS.entries()) {
    const wrapper = document.createElement('div');
    wrapper.className = 'field';
    wrapper.dataset.accession = String(index + 1).padStart(2, '0');
    const label = document.createElement('label');
    label.textContent = field.labelText;
    const input = document.createElement('input');
    input.id = field.inputId;
    input.type = field.inputType;
    wrapper.append(label, input);
    preview.append(wrapper);
    labels[field.labelKey] = label;
    inputs[field.inputId] = input;
  }
  const refs: PreviewRefs = { labels, inputs };
  const crossXraySpecimen: XraySpecimen = {
    inputs: [
      { key: 'full-name', group: 'Signup', field: 'Full name', element: inputs['full-name'] },
      { key: 'email', group: 'Signup', field: 'Email address', element: inputs.email },
    ],
    connections: [
      {
        key: 'fullNameLabel',
        group: 'Signup',
        labelText: 'Full name',
        label: labels.fullNameLabel,
        intendedInput: inputs['full-name'],
      },
      {
        key: 'emailLabel',
        group: 'Signup',
        labelText: 'Email address',
        label: labels.emailLabel,
        intendedInput: inputs.email,
      },
    ],
  };
  const xray = new WiringXray({
    stage: specimenStage,
    preview,
    panel: revealedPanel,
    svg: wireSvg,
    simpleRoutes: revealedList,
    cards: wireCards,
    labelEvidence,
    warning: xrayWarning,
    nativeLine: nativeStatusLine,
  });
  xray.setSpecimen(crossXraySpecimen);
  const crossNodes = Array.from(preview.children);
  const twin = new TwinIdsSpecimen();
  let currentSpecimen: SpecimenId = 'crossed-labels';
  const selectorButtons = Object.fromEntries(
    SPECIMENS.map((entry) => {
      const control = document.createElement('button');
      control.type = 'button';
      control.className = 'button specimen-selector__button';
      control.dataset.specimen = entry.id;
      control.textContent = `Specimen ${entry.accession} — ${entry.title}`;
      return [entry.id, control];
    }),
  ) as Record<SpecimenId, HTMLButtonElement>;
  specimenSelector.replaceChildren(...SPECIMENS.map((entry) => selectorButtons[entry.id]));
  specimenSelector.hidden = false;

  // Load: never writes. A bad or unreadable record is reported and left in place.
  const state: ViewState = { draft: ORIGINAL_MAP, savedDraft: null, savedTimestamp: null, checkpoint: null, revealed: false };
  const loaded = load(getStorage(window));
  if (loaded.kind === 'ok') {
    state.draft = loaded.record.savedDraft;
    state.savedDraft = loaded.record.savedDraft;
    state.savedTimestamp = loaded.record.savedTimestamp;
    state.checkpoint = loaded.record.checkpoint;
    status.textContent = `Loaded the draft saved ${loaded.record.savedTimestamp}.`;
  } else if (loaded.kind === 'fallback') {
    status.textContent = recoveryMessage(loaded.category);
  }

  const renderedTargets = (): Record<LabelKey, Rendered> => ({
    fullNameLabel: readRendered(labels.fullNameLabel, inputs),
    emailLabel: readRendered(labels.emailLabel, inputs),
  });

  const describeRendered = (r: Rendered): string =>
    r === 'unexpected' ? 'an unexpected element outside this lesson' : describeTarget(r);

  function setPromise(id: SpecimenId): void {
    const strong = document.createElement('strong');
    if (id === 'crossed-labels') {
      strong.textContent = 'Email address';
      specimenPromise.replaceChildren('Click ', strong, '. See where it really goes.');
    } else {
      strong.textContent = 'Billing Street';
      specimenPromise.replaceChildren('Click ', strong, '. See which address really gets focus.');
    }
  }

  function applySpecimenChrome(id: SpecimenId): void {
    const entry = specimen(id);
    specimenKicker.textContent = `Specimen ${entry.accession} · ${entry.title}`;
    accessionNumber.textContent = `PT–${entry.accession}`;
    previewHeading.textContent = entry.heading;
    specimenIdLine.textContent = entry.fixtureId;
    specimenInstruction.textContent = entry.instruction;
    setPromise(id);
    for (const candidate of SPECIMENS) {
      const selected = candidate.id === id;
      selectorButtons[candidate.id].setAttribute('aria-pressed', String(selected));
      selectorButtons[candidate.id].classList.toggle('specimen-selector__button--active', selected);
    }
    const twinActive = id === 'twin-ids';
    specimenStage.classList.toggle('specimen-stage--twin', twinActive);
    for (const control of [buttons.reconnect, buttons.disconnect, buttons.save, buttons.restore, buttons.download]) {
      control.hidden = twinActive;
    }
    buttons.repairTwin.hidden = !twinActive;
    buttons.downloadTwin.hidden = !twinActive;
    comparisonSection.hidden = twinActive;
    savedInfo.hidden = twinActive;
    const copy = twinActive
      ? [
          'This is one of two authored lesson fixtures.',
          'Twin IDs is session-local and does not use saved history.',
          "This check covers only this specimen's authored label and ID relationships.",
        ]
      : [
          'Crossed Labels is one of two authored lesson fixtures.',
          'The downloaded starter does not collect responses.',
          'This check covers only the two supported label relationships.',
        ];
    scopeLines.forEach((line, index) => {
      line.textContent = copy[index] ?? '';
    });
  }

  /** Recompute everything derived, reading live label.control. Never touches `for` attributes. */
  function updateDerived(): void {
    const rendered = renderedTargets();
    const guard = checkConsistency(refs, state.draft);
    xray.setVisible(state.revealed);

    // Reveal connections: text from the live label.control relationship.
    buttons.reveal.setAttribute('aria-expanded', String(state.revealed));
    revealedPanel.hidden = !state.revealed;
    revealedList.replaceChildren(
      ...LABEL_KEYS.map((key) => {
        const li = document.createElement('li');
        li.dataset.label = key;
        li.textContent = `${fieldFor(key).labelText} → ${describeRendered(rendered[key])}`;
        return li;
      }),
    );

    // Comparison: original → current, current read from the DOM.
    const unexpected = LABEL_KEYS.some((key) => rendered[key] === 'unexpected');
    if (unexpected) {
      comparisonMessage.textContent = MISMATCH_MESSAGE;
      comparisonTable.hidden = true;
      comparisonBody.replaceChildren();
    } else {
      comparisonMessage.textContent = '';
      comparisonTable.hidden = false;
      const current = rendered as AssociationMap;
      comparisonBody.replaceChildren(
        ...compare(current, state.checkpoint).map((row) => {
          const tr = document.createElement('tr');
          tr.dataset.label = row.label;
          const cells = [
            fieldFor(row.label).labelText,
            describeTarget(row.originalTarget),
            describeTarget(row.currentTarget),
            row.matchesIntended ? 'Yes' : 'No',
            statusText(row),
          ];
          tr.append(
            ...cells.map((text, i) => {
              const cell = document.createElement(i === 0 ? 'th' : 'td');
              if (i === 0) cell.setAttribute('scope', 'row');
              cell.textContent = text;
              return cell;
            }),
          );
          return tr;
        }),
      );
    }

    // Availability, all from the one validated Draft plus the live DOM check.
    const correct = mapsEqual(state.draft, INTENDED_MAP);
    specimenState.textContent = !guard.agree
      ? 'Mismatch'
      : correct
        ? 'Repaired'
        : state.draft.emailLabel === null
          ? 'Open end'
          : 'Crossed';
    guardMessage.textContent = guard.agree ? '' : MISMATCH_MESSAGE;
    buttons.save.disabled = !guard.agree;
    buttons.download.disabled = !guard.agree || !correct;
    downloadNote.textContent = guard.agree && !correct ? DOWNLOAD_BLOCKED_MESSAGE : '';
    buttons.restore.disabled = state.checkpoint === null;

    savedAt.textContent = state.savedTimestamp ?? 'Not saved on this device';
    checkpointAt.textContent = state.checkpoint ? state.checkpoint.timestamp : 'None';
  }

  /** Apply the Crossed Labels Draft: only the two `for` attributes change. */
  function render(): void {
    for (const field of FIELDS) {
      const target = state.draft[field.labelKey];
      const label = labels[field.labelKey];
      if (target === null) label.removeAttribute('for');
      else label.setAttribute('for', target);
    }
    updateDerived();
  }

  function updateTwinDerived(): void {
    twin.refreshOrderStatus();
    buttons.reveal.setAttribute('aria-expanded', String(state.revealed));
    xray.setVisible(state.revealed);
    xray.render(true);
    const repaired = twin.canExport();
    specimenState.textContent = repaired
      ? twin.stressActive
        ? `Repaired · ${twin.sourceOrder() === 'shipping-first' ? 'Shipping first' : 'Billing first'}`
        : 'Repaired'
      : twin.stressActive
        ? `Twin IDs · ${twin.sourceOrder() === 'shipping-first' ? 'Shipping first' : 'Billing first'}`
        : 'Twin IDs';
    buttons.repairTwin.disabled = twin.state === 'repaired';
    buttons.downloadTwin.disabled = !repaired;
    guardMessage.textContent = '';
    downloadNote.textContent = repaired ? '' : 'Repair duplicate IDs to enable download';
  }

  function refreshCurrent(): void {
    if (currentSpecimen === 'crossed-labels') updateDerived();
    else updateTwinDerived();
  }

  function switchSpecimen(next: SpecimenId): void {
    if (next === currentSpecimen) return;
    if (currentSpecimen === 'twin-ids') twin.exitStressTest();
    currentSpecimen = next;
    applySpecimenChrome(next);
    status.textContent = '';
    guardMessage.textContent = '';
    if (next === 'crossed-labels') {
      preview.replaceChildren(...crossNodes);
      xray.setSpecimen(crossXraySpecimen);
      render();
    } else {
      preview.replaceChildren(twin.root);
      xray.setSpecimen(twin.xray());
      updateTwinDerived();
    }
  }

  for (const entry of SPECIMENS) {
    selectorButtons[entry.id].addEventListener('click', () => switchSpecimen(entry.id));
  }

  /** Pre-action check: re-read live label.control right before a side effect. */
  function preActionCheckPasses(): boolean {
    if (checkConsistency(refs, state.draft).agree) return true;
    status.textContent = MISMATCH_MESSAGE;
    updateDerived(); // refresh the blocked state without re-rendering over the DOM
    return false;
  }

  buttons.reveal.addEventListener('click', () => {
    state.revealed = !state.revealed;
    refreshCurrent();
  });

  buttons.reconnect.addEventListener('click', () => {
    state.draft = reconnect();
    status.textContent = 'Both labels reconnected; not saved yet.';
    render();
  });

  buttons.disconnect.addEventListener('click', () => {
    state.draft = disconnectEmail(state.draft);
    status.textContent = 'Email label disconnected; not saved yet.';
    render();
  });

  buttons.save.addEventListener('click', () => {
    if (!preActionCheckPasses()) return;
    const outcome = save(getStorage(window), state.draft, state.checkpoint, () => new Date().toISOString());
    if (outcome.kind === 'ok') {
      // Commit only from the record that was actually written.
      state.savedDraft = outcome.record.savedDraft;
      state.savedTimestamp = outcome.record.savedTimestamp;
      state.checkpoint = outcome.record.checkpoint;
      const kept = mapsEqual(outcome.record.savedDraft, INTENDED_MAP)
        ? ' This correct pair is now the checkpoint.'
        : outcome.record.checkpoint
          ? ' The earlier correct checkpoint was kept.'
          : '';
      status.textContent = `Draft saved ${outcome.record.savedTimestamp}.${kept}`;
    } else {
      status.textContent = NOT_SAVED_MESSAGE;
    }
    updateDerived();
  });

  buttons.restore.addEventListener('click', () => {
    if (!state.checkpoint) return;
    state.draft = restore(state.checkpoint);
    status.textContent = RESTORED_MESSAGE;
    render();
  });

  buttons.download.addEventListener('click', () => {
    if (!preActionCheckPasses()) return;
    const html = buildStarterHtml(state.draft);
    if (html === null) {
      status.textContent = DOWNLOAD_BLOCKED_MESSAGE;
      updateDerived();
      return;
    }
    triggerDownload(html, DOWNLOAD_NAME);
  });

  buttons.repairTwin.addEventListener('click', () => {
    twin.repair();
    status.textContent = 'Billing IDs and their native label targets repaired; session only.';
    updateTwinDerived();
  });

  twin.flipButton.addEventListener('click', () => {
    twin.flipHtmlOrder();
    status.textContent = 'HTML source order flipped. The card positions are pinned; this is not the repair.';
    updateTwinDerived();
  });

  twin.resetButton.addEventListener('click', () => {
    twin.exitStressTest();
    status.textContent = 'Source order stress test closed; Shipping is first in the HTML again.';
    updateTwinDerived();
  });

  buttons.downloadTwin.addEventListener('click', () => {
    if (twin.download()) return;
    status.textContent = 'Twin IDs download blocked: repair and verify all four live relationships first.';
    updateTwinDerived();
  });

  applySpecimenChrome('crossed-labels');
  render();
}
