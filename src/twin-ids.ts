import { triggerDownload } from './exporter';
import type { XraySpecimen } from './xray';

export const TWIN_DOWNLOAD_NAME = 'poltertype-twin-ids-v1-starter.html';

export type TwinKey = 'shippingStreet' | 'shippingCity' | 'billingStreet' | 'billingCity';
type TwinState = 'original' | 'repaired';
export type TwinSourceOrder = 'shipping-first' | 'billing-first';

type TwinField = Readonly<{
  key: TwinKey;
  group: 'Shipping' | 'Billing';
  field: 'Street' | 'City';
  originalId: 'street' | 'city';
  repairedId: 'street' | 'city' | 'street-billing' | 'city-billing';
}>;

const TWIN_FIELDS: readonly TwinField[] = Object.freeze([
  { key: 'shippingStreet', group: 'Shipping', field: 'Street', originalId: 'street', repairedId: 'street' },
  { key: 'shippingCity', group: 'Shipping', field: 'City', originalId: 'city', repairedId: 'city' },
  { key: 'billingStreet', group: 'Billing', field: 'Street', originalId: 'street', repairedId: 'street-billing' },
  { key: 'billingCity', group: 'Billing', field: 'City', originalId: 'city', repairedId: 'city-billing' },
]);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export class TwinIdsSpecimen {
  readonly root: HTMLElement;
  readonly cards: HTMLElement;
  readonly groups: Readonly<Record<'shipping' | 'billing', HTMLElement>>;
  readonly labels: Readonly<Record<TwinKey, HTMLLabelElement>>;
  readonly inputs: Readonly<Record<TwinKey, HTMLInputElement>>;
  readonly flipButton: HTMLButtonElement;
  readonly resetButton: HTMLButtonElement;
  readonly orderStatus: HTMLElement;
  #state: TwinState = 'original';
  #stressActive = false;

  constructor() {
    const root = document.createElement('div');
    root.className = 'twin-specimen';
    root.dataset.specimen = 'twin-ids';

    const lab = document.createElement('section');
    lab.className = 'source-order-lab';
    lab.setAttribute('aria-labelledby', 'source-order-title');
    const labHeading = document.createElement('div');
    const title = document.createElement('h3');
    title.id = 'source-order-title';
    title.textContent = 'Source order stress test';
    const explanation = document.createElement('p');
    explanation.textContent =
      'This deliberate source-order change can change keyboard reading and tab sequence. It is not the repair.';
    labHeading.append(title, explanation);
    const controls = document.createElement('div');
    controls.className = 'source-order-lab__controls';
    const flipButton = document.createElement('button');
    flipButton.type = 'button';
    flipButton.className = 'button';
    flipButton.textContent = 'Flip HTML order';
    flipButton.setAttribute('aria-pressed', 'false');
    const resetButton = document.createElement('button');
    resetButton.type = 'button';
    resetButton.className = 'button';
    resetButton.textContent = 'Exit stress test';
    controls.append(flipButton, resetButton);
    const orderStatus = document.createElement('p');
    orderStatus.className = 'source-order-lab__status';
    orderStatus.setAttribute('role', 'status');
    lab.append(labHeading, controls, orderStatus);

    const cards = document.createElement('div');
    cards.className = 'twin-groups';
    const labels = {} as Record<TwinKey, HTMLLabelElement>;
    const inputs = {} as Record<TwinKey, HTMLInputElement>;
    const groups = {} as Record<'shipping' | 'billing', HTMLElement>;

    for (const groupName of ['Shipping', 'Billing'] as const) {
      const groupKey = groupName.toLowerCase() as 'shipping' | 'billing';
      const group = document.createElement('section');
      group.className = 'address-card';
      group.dataset.group = groupKey;
      const heading = document.createElement('h3');
      heading.textContent = `${groupName} address`;
      group.append(heading);
      for (const [index, field] of TWIN_FIELDS.filter((item) => item.group === groupName).entries()) {
        const wrapper = document.createElement('div');
        wrapper.className = 'field twin-field';
        wrapper.dataset.accession = `${groupName[0]}${index + 1}`;
        const label = document.createElement('label');
        label.textContent = field.field;
        label.htmlFor = field.originalId;
        const input = document.createElement('input');
        input.type = 'text';
        input.id = field.originalId;
        wrapper.append(label, input);
        group.append(wrapper);
        labels[field.key] = label;
        inputs[field.key] = input;
      }
      groups[groupKey] = group;
      cards.append(group);
    }
    root.append(lab, cards);
    this.root = root;
    this.cards = cards;
    this.groups = groups;
    this.labels = labels;
    this.inputs = inputs;
    this.flipButton = flipButton;
    this.resetButton = resetButton;
    this.orderStatus = orderStatus;
    this.#refreshOrderStatus();
  }

  get state(): TwinState {
    return this.#state;
  }

  get stressActive(): boolean {
    return this.#stressActive;
  }

  sourceOrder(): TwinSourceOrder {
    return this.cards.firstElementChild === this.groups.billing ? 'billing-first' : 'shipping-first';
  }

  /** Refresh target names after this retained specimen is mounted. */
  refreshOrderStatus(): void {
    this.#refreshOrderStatus();
  }

  flipHtmlOrder(): void {
    this.#stressActive = true;
    this.cards.dataset.orderStress = 'true';
    if (this.sourceOrder() === 'shipping-first') this.cards.append(this.groups.billing, this.groups.shipping);
    else this.cards.append(this.groups.shipping, this.groups.billing);
    this.#refreshOrderStatus();
  }

  /** Restore canonical DOM/visual order without changing a valid repair. */
  exitStressTest(): void {
    this.cards.append(this.groups.shipping, this.groups.billing);
    this.#stressActive = false;
    delete this.cards.dataset.orderStress;
    this.#refreshOrderStatus();
  }

  repair(): void {
    if (this.#state !== 'repaired') {
      for (const field of TWIN_FIELDS.filter((item) => item.group === 'Billing')) {
        const input = this.inputs[field.key];
        const label = this.labels[field.key];
        input.id = field.repairedId;
        label.htmlFor = field.repairedId;
      }
      this.#state = 'repaired';
    }
    this.#refreshOrderStatus();
  }

  xray(): XraySpecimen {
    return {
      drawSvg: false,
      inputs: TWIN_FIELDS.map((field) => ({
        key: field.key,
        group: field.group,
        field: field.field,
        element: this.inputs[field.key],
      })),
      connections: TWIN_FIELDS.map((field) => ({
        key: field.key,
        group: field.group,
        labelText: field.field,
        label: this.labels[field.key],
        intendedInput: this.inputs[field.key],
      })),
    };
  }

  canExport(): boolean {
    if (this.#state !== 'repaired') return false;
    const inputElements = TWIN_FIELDS.map((field) => this.inputs[field.key]);
    const ids = inputElements.map((input) => input.id);
    if (new Set(ids).size !== inputElements.length) return false;
    return TWIN_FIELDS.every((field) => {
      const label = this.labels[field.key];
      const input = this.inputs[field.key];
      return label.control === input && input.labels?.length === 1 && input.labels[0] === label;
    });
  }

  buildStarterHtml(): string | null {
    if (!this.canExport()) return null;
    const groups = (['Shipping', 'Billing'] as const).map((group) => {
      const fields = TWIN_FIELDS.filter((field) => field.group === group)
        .map((field) => {
          const id = this.inputs[field.key].id;
          return [
            '        <div class="field">',
            `          <label for="${escapeHtml(id)}">${escapeHtml(field.field)}</label>`,
            `          <input id="${escapeHtml(id)}" type="text">`,
            '        </div>',
          ].join('\n');
        })
        .join('\n');
      return `      <section>\n        <h2>${group} address</h2>\n${fields}\n      </section>`;
    });
    return [
      '<!doctype html>',
      '<html lang="en">',
      '  <head>',
      '    <meta charset="utf-8">',
      '    <meta name="viewport" content="width=device-width, initial-scale=1">',
      '    <title>Shipping and billing address starter</title>',
      '    <style>',
      '      body { font-family: system-ui, sans-serif; margin: 2rem; line-height: 1.5; }',
      '      main { max-width: 48rem; }',
      '      section { margin-bottom: 2rem; }',
      '      .field { display: grid; gap: .25rem; margin-bottom: 1rem; max-width: 24rem; }',
      '      input { font: inherit; padding: .45rem; }',
      '      input:focus-visible { outline: 3px solid #1d4ed8; outline-offset: 2px; }',
      '    </style>',
      '  </head>',
      '  <body>',
      '    <main>',
      '      <h1>Address details</h1>',
      "      <p>Demo only; responses aren't collected.</p>",
      groups.join('\n'),
      '    </main>',
      '  </body>',
      '</html>',
      '',
    ].join('\n');
  }

  download(): boolean {
    const html = this.buildStarterHtml();
    if (html === null) return false;
    triggerDownload(html, TWIN_DOWNLOAD_NAME);
    return true;
  }

  #targetName(label: HTMLLabelElement): string {
    const control = label.control;
    if (control === this.inputs.shippingStreet) return 'Shipping Street';
    if (control === this.inputs.billingStreet) return 'Billing Street';
    return control === null ? 'no target' : 'unknown target';
  }

  #refreshOrderStatus(): void {
    const order = this.sourceOrder() === 'shipping-first' ? 'Shipping first' : 'Billing first';
    const experiment = this.#stressActive ? 'Screen layout unchanged.' : 'Stress test inactive.';
    this.orderStatus.textContent =
      `HTML order: ${order}. ${experiment} ` +
      `Billing Street target: ${this.#targetName(this.labels.billingStreet)}. ` +
      `Shipping Street target: ${this.#targetName(this.labels.shippingStreet)}.`;
    this.flipButton.setAttribute('aria-pressed', String(this.#stressActive));
    this.resetButton.dataset.active = String(this.#stressActive);
    this.root.classList.toggle('twin-specimen--stress-active', this.#stressActive);
  }
}
