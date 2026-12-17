/**
 * Copyright since 2026 Mifos Initiative
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { Dates } from 'app/core/utils/dates';
import { LoansService } from 'app/loans/loans.service';
import { LoanProductService } from 'app/products/loan-products/services/loan-product.service';
import { SettingsService } from 'app/settings/settings.service';
import { ForeclosureComponent } from './foreclosure.component';

describe('ForeclosureComponent', () => {
  /** The foreclosure quote for the business date, as the action resolver returns it. */
  const businessDateQuote = {
    date: [2024, 3, 1],
    amount: 1050,
    principalPortion: 1000,
    interestPortion: 40,
    feeChargesPortion: 10,
    penaltyChargesPortion: 0
  };
  /** The quote for a later date: more interest and a penalty, so a higher total. */
  const laterDateQuote = { ...businessDateQuote, amount: 1075, interestPortion: 60, penaltyChargesPortion: 5 };

  let loansServiceStub: { getForeclosureData: jest.Mock; loanForclosureData: jest.Mock };

  function createComponent(): ForeclosureComponent {
    loansServiceStub = {
      getForeclosureData: jest.fn(() => of(laterDateQuote)),
      loanForclosureData: jest.fn(() => of({}))
    };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { params: { loanId: '1' } } } },
        { provide: Router, useValue: { navigate: jest.fn() } },
        { provide: LoansService, useValue: loansServiceStub },
        { provide: LoanProductService, useValue: { isLoanProduct: true, isWorkingCapital: false } },
        {
          provide: SettingsService,
          useValue: { businessDate: new Date(2024, 2, 1), dateFormat: 'dd MMMM yyyy', language: { code: 'en' } }
        },
        {
          provide: Dates,
          useValue: {
            parseDate: (value: number[]) => new Date(value[0], value[1] - 1, value[2]),
            formatDate: () => '15 March 2024'
          }
        }
      ]
    });
    const component = TestBed.runInInjectionContext(() => new ForeclosureComponent());
    component.dataObject = businessDateQuote;
    component.ngOnInit();
    return component;
  }

  it('starts with the total of the business date quote', () => {
    const component = createComponent();

    expect(component.foreclosureForm.getRawValue().transactionAmount).toBe(1050);
  });

  it('shows the total of the new quote when the foreclosure date changes', () => {
    const component = createComponent();

    component.foreclosureForm.controls.transactionDate.setValue(new Date(2024, 2, 15));

    expect(loansServiceStub.getForeclosureData).toHaveBeenCalledWith(
      '1',
      expect.objectContaining({ command: 'foreclosure', transactionDate: '15 March 2024' })
    );
    expect(component.foreclosureForm.getRawValue()).toEqual(
      expect.objectContaining({
        outstandingInterestPortion: 60,
        outstandingPenaltyChargesPortion: 5,
        transactionAmount: 1075
      })
    );
  });
});
