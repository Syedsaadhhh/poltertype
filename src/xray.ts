export type XrayInput = Readonly<{
  key: string;
  group: string;
  field: string;
  element: HTMLInputElement;
}>;

export type XrayConnection = Readonly<{
  key: string;
  group: string;
  labelText: string;
  label: HTMLLabelElement;
  intendedInput: HTMLInputElement;
}>;

export type XraySpecimen = Readonly<{
  /** Twin IDs uses group-qualified text cards; Crossed Labels keeps decorative SVG. */
  drawSvg?: boolean;
  inputs: readonly XrayInput[];
  connections: readonly XrayConnection[];
}>;

export type WireState = 'correct' | 'wrong' | 'open' | 'unexpected';

type ObservedConnection = XrayConnection & {
  state: WireState;
  actual: XrayInput | null;
  rawControl: HTMLElement | null;
};

const SVG_NS = 'http://www.w3.org/2000/svg';

function svg<K extends keyof SVGElementTagNameMap>(name: K): SVGElementTagNameMap[K] {
  return document.createElementNS(SVG_NS, name);
}

function quoted(text: string): string {
  return `“${text}”`;
}

/**
 * Presentation-only X-ray. It never decides whether Save or Download is valid.
 * Every route starts with the live HTMLLabelElement.control object and compares
 * that object with the retained mounted input objects.
 */
export class WiringXray {
  readonly #stage: HTMLElement;
  readonly #preview: HTMLElement;
  readonly #panel: HTMLElement;
  readonly #svg: SVGSVGElement;
  readonly #simpleRoutes: HTMLUListElement;
  readonly #cards: HTMLElement;
  readonly #labelEvidence: HTMLElement;
  readonly #warning: HTMLElement;
  readonly #nativeLine: HTMLElement;
  readonly #resizeObserver: ResizeObserver;
  #specimen: XraySpecimen | null = null;
  #visible = false;
  #frame = 0;

  constructor(options: {
    stage: HTMLElement;
    preview: HTMLElement;
    panel: HTMLElement;
    svg: SVGSVGElement;
    simpleRoutes: HTMLUListElement;
    cards: HTMLElement;
    labelEvidence: HTMLElement;
    warning: HTMLElement;
    nativeLine: HTMLElement;
  }) {
    this.#stage = options.stage;
    this.#preview = options.preview;
    this.#panel = options.panel;
    this.#svg = options.svg;
    this.#simpleRoutes = options.simpleRoutes;
    this.#cards = options.cards;
    this.#labelEvidence = options.labelEvidence;
    this.#warning = options.warning;
    this.#nativeLine = options.nativeLine;
    this.#resizeObserver = new ResizeObserver(() => this.#scheduleGeometry(false));
    this.#resizeObserver.observe(this.#stage);
    this.#resizeObserver.observe(this.#preview);
    this.#resizeObserver.observe(this.#panel);
    window.addEventListener('resize', () => this.#scheduleGeometry(false), { passive: true });
  }

  setSpecimen(specimen: XraySpecimen): void {
    this.#specimen = specimen;
    this.render(true);
  }

  setVisible(visible: boolean): void {
    this.#visible = visible;
    this.#panel.hidden = !visible;
    this.#svg.toggleAttribute('hidden', !visible);
    if (visible) this.render(true);
    else this.#cancelFrame();
  }

  render(animate = true): void {
    if (!this.#specimen) return;
    const observed = this.#observe(this.#specimen);
    this.#renderText(observed);
    if (this.#visible) this.#scheduleGeometry(animate);
  }

  #observe(specimen: XraySpecimen): ObservedConnection[] {
    return specimen.connections.map((connection) => {
      const rawControl = connection.label.control;
      if (rawControl === null) return { ...connection, state: 'open', actual: null, rawControl: null };
      const actual = specimen.inputs.find((input) => input.element === rawControl) ?? null;
      if (!actual) return { ...connection, state: 'unexpected', actual: null, rawControl };
      return {
        ...connection,
        state: actual.element === connection.intendedInput ? 'correct' : 'wrong',
        actual,
        rawControl,
      };
    });
  }

  #renderText(observed: readonly ObservedConnection[]): void {
    const unexpected = observed.filter((item) => item.state === 'unexpected');
    this.#warning.textContent =
      unexpected.length === 0
        ? ''
        : `Unexpected target for ${unexpected.map((item) => `${item.group} ${item.labelText}`).join(', ')}. No authoritative wire is shown.`;

    const wrong = observed.filter((item) => item.state === 'wrong').length;
    const open = observed.filter((item) => item.state === 'open').length;
    this.#nativeLine.textContent =
      unexpected.length > 0
        ? 'The rendered connection no longer matches this authored specimen.'
        : wrong > 0
          ? observed.length === 2
            ? 'Both labels exist. The wrong field still gets focus.'
            : `${wrong} labels lead to the first matching fields instead of their intended group.`
          : open > 0
            ? 'An open endpoint means the label has no native target.'
            : 'The browser now resolves every label to its intended field.';

    this.#simpleRoutes.replaceChildren(
      ...observed.map((item) => {
        const li = document.createElement('li');
        li.dataset.label = item.key;
        const duplicateText = observed.filter((candidate) => candidate.labelText === item.labelText).length > 1;
        const actual =
          item.state === 'open'
            ? 'no target'
            : item.state === 'unexpected'
              ? 'an unexpected element outside this lesson'
              : `${duplicateText ? `${item.actual!.group} ` : ''}${item.actual!.field} input (#${item.actual!.element.id})`;
        const displayLabel = duplicateText ? `${item.group} ${item.labelText}` : item.labelText;
        li.textContent = `${displayLabel} → ${actual}`;
        return li;
      }),
    );

    this.#cards.replaceChildren(
      ...observed.map((item) => {
        const article = document.createElement('article');
        article.className = `wire-card wire-card--${item.state}`;
        article.dataset.connection = item.key;
        article.dataset.status = item.state;
        const heading = document.createElement('h3');
        heading.textContent = `${item.group} · ${item.labelText}`;
        const forLine = document.createElement('p');
        const code = document.createElement('code');
        code.textContent = item.label.htmlFor ? `for="${item.label.htmlFor}"` : 'no for attribute';
        forLine.append('Current ', code);
        const actual = document.createElement('p');
        actual.className = 'wire-card__actual';
        actual.textContent =
          item.state === 'open'
            ? 'Actual destination: open end — no target'
            : item.state === 'unexpected'
              ? 'Actual destination: unexpected element — wire withheld'
              : `Actual destination: ${item.actual!.group} ${item.actual!.field} (#${item.actual!.element.id})`;
        const status = document.createElement('p');
        status.className = 'wire-card__status';
        status.textContent =
          item.state === 'correct'
            ? 'Correct route · solid endpoint'
            : item.state === 'wrong'
              ? 'Wrong route · crossed endpoint'
              : item.state === 'open'
                ? 'Open route · ring endpoint'
                : 'Unknown route · warning';
        article.append(heading, forLine, actual, status);
        return article;
      }),
    );

    const specimen = this.#specimen!;
    this.#labelEvidence.replaceChildren(
      ...specimen.inputs.map((input) => {
        const row = document.createElement('div');
        row.className = 'label-evidence__row';
        row.dataset.input = input.key;
        const name = document.createElement('dt');
        name.textContent = `${input.group} · ${input.field} (#${input.element.id})`;
        const value = document.createElement('dd');
        const linked = Array.from(input.element.labels ?? []);
        if (linked.length === 0) {
          value.textContent = 'No linked label';
        } else {
          const descriptions = linked.map((label) => {
            const descriptor = specimen.connections.find((connection) => connection.label === label);
            return descriptor ? `${descriptor.group} — ${quoted(descriptor.labelText)}` : quoted(label.textContent?.trim() || 'Unnamed label');
          });
          value.textContent = `Linked label text: ${descriptions.join('; ')}`;
        }
        row.append(name, value);
        return row;
      }),
    );
  }

  #scheduleGeometry(animate: boolean): void {
    this.#cancelFrame();
    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.#drawGeometry(animate);
    });
  }

  #cancelFrame(): void {
    if (this.#frame) cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }

  #drawGeometry(animate: boolean): void {
    if (!this.#visible || !this.#specimen || this.#panel.hidden) return;
    if (this.#specimen.drawSvg === false) {
      this.#svg.replaceChildren();
      return;
    }
    const observed = this.#observe(this.#specimen);
    const stageRect = this.#stage.getBoundingClientRect();
    const previewRect = this.#preview.getBoundingClientRect();
    const panelRect = this.#panel.getBoundingClientRect();
    if (stageRect.width === 0 || stageRect.height === 0) return;

    this.#svg.setAttribute('viewBox', `0 0 ${stageRect.width} ${stageRect.height}`);
    this.#svg.replaceChildren();
    const wrongCount = observed.filter((item) => item.state === 'wrong').length;

    observed.forEach((item, index) => {
      if (item.state === 'unexpected') return;
      const labelRect = item.label.getBoundingClientRect();
      const targetRect = item.actual?.element.getBoundingClientRect() ?? null;
      const startX = previewRect.right - stageRect.left + 8;
      const startY = labelRect.top + labelRect.height / 2 - stageRect.top;
      const laneBase = Math.max(startX + 28, panelRect.left - stageRect.left + 18);
      const laneX = laneBase + index * 16;
      const endX = targetRect ? previewRect.right - stageRect.left + 8 : laneX + 34;
      const endY = targetRect ? targetRect.top + targetRect.height / 2 - stageRect.top : startY + 24;

      const group = svg('g');
      group.dataset.connection = item.key;
      group.dataset.status = item.state;
      group.setAttribute('class', `wire-route wire-route--${item.state}${animate ? ' wire-route--trace' : ''}`);

      const path = svg('path');
      path.setAttribute('class', 'wire-route__path');
      path.setAttribute('d', `M ${startX} ${startY} H ${laneX} V ${endY} H ${endX}`);
      path.setAttribute('fill', 'none');
      path.setAttribute('pathLength', '1');

      const start = svg('circle');
      start.setAttribute('class', 'wire-route__start');
      start.setAttribute('cx', String(startX));
      start.setAttribute('cy', String(startY));
      start.setAttribute('r', '4');

      const end = svg(item.state === 'wrong' ? 'rect' : 'circle');
      end.setAttribute('class', `wire-route__end wire-route__end--${item.state}`);
      if (end instanceof SVGRectElement) {
        end.setAttribute('x', String(endX - 5));
        end.setAttribute('y', String(endY - 5));
        end.setAttribute('width', '10');
        end.setAttribute('height', '10');
        end.setAttribute('transform', `rotate(45 ${endX} ${endY})`);
      } else {
        end.setAttribute('cx', String(endX));
        end.setAttribute('cy', String(endY));
        end.setAttribute('r', item.state === 'open' ? '7' : '5');
      }
      group.append(path, start, end);

      // A paper-backed bridge marks separated crossing routes without relying on color.
      if (item.state === 'wrong' && wrongCount > 1 && index === 1) {
        const bridge = svg('circle');
        bridge.dataset.wireBridge = 'true';
        bridge.setAttribute('class', 'wire-route__bridge');
        bridge.setAttribute('cx', String(laneX));
        bridge.setAttribute('cy', String((startY + endY) / 2));
        bridge.setAttribute('r', '7');
        group.append(bridge);
      }
      this.#svg.append(group);
    });
  }
}
