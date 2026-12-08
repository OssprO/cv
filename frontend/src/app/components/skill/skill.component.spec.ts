import { TestBed } from '@angular/core/testing';

import { SkillItem } from '../../data/cv.models';
import { SkillComponent } from './skill.component';

function render(skill: SkillItem): HTMLElement {
  const fixture = TestBed.createComponent(SkillComponent);
  fixture.componentRef.setInput('skill', skill);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('SkillComponent', () => {
  it('shows a bar, labelled with the skill, for a level above 0', () => {
    const element = render({ id: 1, name: 'Angular', percentage: 90, skills: [] });

    const bar = element.querySelector('[role="progressbar"]');
    expect(bar?.getAttribute('aria-label')).toBe('Angular');
    expect(bar?.getAttribute('aria-valuenow')).toBe('90');
  });

  it('shows only the name of a skill at 0, and a bar for each subskill above 0', () => {
    const element = render({
      id: 1,
      name: 'Testing',
      percentage: 0,
      skills: [
        { id: 2, name: 'Vitest', percentage: 80 },
        { id: 3, name: 'Karma', percentage: 0 },
      ],
    });

    const bars = [...element.querySelectorAll('[role="progressbar"]')];
    expect(bars.map((bar) => bar.getAttribute('aria-label'))).toEqual(['Vitest']);
    expect(element.textContent).toContain('Testing');
    expect(element.textContent).toContain('Karma');
  });
});
