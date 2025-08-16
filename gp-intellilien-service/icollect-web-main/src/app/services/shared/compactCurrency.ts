import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'compactCurrency'
})

export class CompactCurrencyPipe implements PipeTransform {
    transform(value: any, currency: string = 'USD'): string {
        if (Number(value) == null) return '';

        if (Number(value) >= 1_000_000) {
            return new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: currency,
                notation: 'compact',
                compactDisplay: 'short',
                maximumFractionDigits: 1
            }).format(Number(value));
        }

        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currency,
            maximumFractionDigits: 2
        }).format(Number(value));
    }

}
