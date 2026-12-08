import { ErrorHandler } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Period } from '../../data/cv.models';
import { TimeCircleComponent } from './time-circle.component';

// jsdom has no canvas: getContext() returns null. A stub records the drawing calls.
function stubCanvasContext() {
  const context = {
    arc: vi.fn(),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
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

const period: Period = { color: '#000', start: '2015-01-01', end: '2018-06-01' };

function setPeriods(
  fixture: ComponentFixture<TimeCircleComponent>,
  periods: Partial<Record<'jobs' | 'freelances' | 'education', Period[]>>,
): void {
  for (const name of ['jobs', 'freelances', 'education'] as const) {
    fixture.componentRef.setInput(name, periods[name] ?? []);
  }
}

describe('TimeCircleComponent', () => {
  afterEach(() => vi.restoreAllMocks());

  it('draws one arc per job, freelance and school', async () => {
    const context = stubCanvasContext();
    const fixture = TestBed.createComponent(TimeCircleComponent);
    setPeriods(fixture, { jobs: [period, period], freelances: [period], education: [period] });

    await fixture.whenStable();

    expect(context.arc).toHaveBeenCalledTimes(4);
  });

  it('labels the odd years only', async () => {
    const context = stubCanvasContext();
    const fixture = TestBed.createComponent(TimeCircleComponent);
    setPeriods(fixture, {});

    await fixture.whenStable();

    const years = context.fillText.mock.calls.map(([text]) => Number(text));
    expect(years.length).toBeGreaterThan(0);
    expect(years.every((year) => year % 2 === 1)).toBe(true);
  });

  it('clears and draws again when the periods change', async () => {
    const context = stubCanvasContext();
    const fixture = TestBed.createComponent(TimeCircleComponent);
    setPeriods(fixture, { jobs: [period, period] });
    await fixture.whenStable();
    context.arc.mockClear();

    setPeriods(fixture, { jobs: [period] });
    await fixture.whenStable();

    expect(context.clearRect).toHaveBeenCalledTimes(2);
    expect(context.arc).toHaveBeenCalledTimes(1);
  });

  it('skips a period without a start or a color', async () => {
    const context = stubCanvasContext();
    const fixture = TestBed.createComponent(TimeCircleComponent);
    setPeriods(fixture, {
      jobs: [period, { ...period, start: null }],
      education: [{ ...period, color: null }],
    });

    await fixture.whenStable();

    expect(context.arc).toHaveBeenCalledTimes(1);
  });

  it('places a period by its year and month, whatever the time zone', async () => {
    const context = stubCanvasContext();
    const fixture = TestBed.createComponent(TimeCircleComponent);
    setPeriods(fixture, { jobs: [{ color: '#000', start: '2005-01-01', end: '2006-01-01' }] });

    await fixture.whenStable();

    // January of the first year is the start of the circle, a year later one year's worth on.
    const yearDegrees = 330 / (new Date().getFullYear() - 2005 + 1);
    const [, , , start, end] = context.arc.mock.calls[0] as number[];
    expect(start).toBeCloseTo((-40 * Math.PI) / 180);
    expect(end).toBeCloseTo(((yearDegrees - 40) * Math.PI) / 180);
  });

  it('draws nothing when the browser gives no 2D context', async () => {
    // Errors in render effects go to the ErrorHandler, not to the test.
    const handleError = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: ErrorHandler, useValue: { handleError } }],
    });
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const fixture = TestBed.createComponent(TimeCircleComponent);
    setPeriods(fixture, { jobs: [period] });

    await fixture.whenStable();

    expect(getContext).toHaveBeenCalledWith('2d');
    expect(handleError).not.toHaveBeenCalled();
  });
});
