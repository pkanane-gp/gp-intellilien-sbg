import {
  Component,
  Input,
  ElementRef,
  ViewChild,
  CUSTOM_ELEMENTS_SCHEMA,
  OnChanges,
  AfterViewInit,
  SimpleChanges,
  EventEmitter,
  Output
} from '@angular/core';
import { CommonModule } from '@angular/common';


interface SelectOption {
  value: string;
  label: string;
  altName?: string
}


@Component({
  selector: 'app-select',
  standalone: true,
  imports: [CommonModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div (change)="onChange($event)" #xSelectElement></div>
  `,
})
export class SelectComponent implements OnChanges, AfterViewInit {

  @Input() options: SelectOption[] = [];
  @Input() selectedValue: string = '';
  @Input() loading: boolean = false;
  @Input() isValid: boolean = true;
  @Input() attributes: { [key: string]: string } = {
    'class': 'select-small bg-transparent',
    'searchable': 'false',
    'dropdown-width': 'max(100%, max-content)',
    'height': '48px'
  };
  @Output() selectedValueChange = new EventEmitter<string>();

  @ViewChild('xSelectElement') xSelectElementRef!: ElementRef<HTMLElement>;

  constructor() { }

  ngAfterViewInit() {
    this.renderSelect();
  }

  private renderSelect() {
    if (!this.xSelectElementRef?.nativeElement) return;
    const attrs = this.buildAttributes();
    this.xSelectElementRef.nativeElement.innerHTML = `
      <x-select ${attrs} selected-value="${this.selectedValue}">
        <div name="x-select-item" value="" default></div>
        ${this.loading 
          ? `<div name="x-select-item" value="" disabled><div style="text-align: center">Loading...</div></div>` 
          : this.options?.length === 0 
            ? `<div name="x-select-item" value="" disabled><div style="text-align: center">No options</div></div>` 
            : this.options?.map(item => `<div name="x-select-item" value="${item.value}" alt-name="${item?.altName || item.label}">${item.label}</div>`).join("")
        }
      </x-select>
    `
  }

  private buildAttributes(): string {

    return Object.entries(this.attributes || {})
      .map(([key, value]) => {
        if (key === 'class') {
          return `class="${value} ${!this.isValid && this.selectedValue === ''  ? 'input-error' : ''}"`;
        }
        return `${key}="${value}"`;
      })
      .join(' ');
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['options'] || changes['selectedValue'] || changes['loading'] || changes['isValid']) {
      this.renderSelect();
    }
  }

  onChange(event: Event) {
    const detailValue = (event as CustomEvent)?.detail?.value;
    if (detailValue !== undefined) {
      this.selectedValue = detailValue;
      this.selectedValueChange.emit(detailValue);
    }
  }
  
}