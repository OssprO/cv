import { TestBed } from '@angular/core/testing';

import { TimeCircleComponent } from './time-circle.component';

// jsdom has no canvas: getContext() returns null. A stub records the drawing calls.
function stubCanvasContext() {
  const context = {
    arc: vi.fn(),
    beginPath: vi.fn(),
    fillText: vi.fn(),
    lineTo: vi.fn(),
    moveTo: vi.fn(),
    restore: vi.fn(),
    rotate: vi.fn(),
    save: vi.fn(),
    stroke: vi.fn(),
    translate: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
  return context;
}

describe('TimeCircleComponent', () => {
  afterEach(() => vi.restoreAllMocks());

  it('draws one arc per job, freelance and school', () => {
    const context = stubCanvasContext();
    const fixture = TestBed.createComponent(TimeCircleComponent);
    const period = { color: '#000', start: '2015-01-01', end: '2018-06-01' };
    fixture.componentRef.setInput('jobs', [period, period]);
    fixture.componentRef.setInput('freelances', [period]);
    fixture.componentRef.setInput('education', [period]);

    fixture.detectChanges();

    expect(context.arc).toHaveBeenCalledTimes(4);
  });

  it('labels the odd years only', () => {
    const context = stubCanvasContext();
    const fixture = TestBed.createComponent(TimeCircleComponent);
    for (const input of ['jobs', 'freelances', 'education']) {
      fixture.componentRef.setInput(input, []);
    }

    fixture.detectChanges();

    const years = context.fillText.mock.calls.map(([text]) => Number(text));
    expect(years.length).toBeGreaterThan(0);
    expect(years.every((year) => year % 2 === 1)).toBe(true);
  });
});
