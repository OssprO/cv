import { Component, input } from '@angular/core';

import { Block } from '../../data/cv.models';

/** Strapi "blocks" rich text: one row per block, one paragraph per piece of text. */
@Component({
  selector: 'cv-rich-text',
  host: { class: 'd-block' },
  template: `
    @for (block of blocks(); track $index) {
      <div class="row">
        <div class="col-12">
          @for (child of block.children; track $index) {
            <p class="text-lvl2">{{ child.text }}</p>
          }
        </div>
      </div>
    }
  `,
})
export class RichTextComponent {
  readonly blocks = input.required<readonly Block[] | null>();
}
