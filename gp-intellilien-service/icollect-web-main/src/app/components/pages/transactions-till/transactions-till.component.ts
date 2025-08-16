import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TabsComponent } from '../../shared/tabs/tabs.component';
import { TabComponent } from '../../shared/tab/tab.component';
import { StepsComponent } from '../../shared/steps/steps.component';
import { StepDirective } from '../../shared/steps/step.directive';
import { Router, RouterModule } from '@angular/router';
import { SelectComponent } from '../../shared/select/select.component';
import { environment } from '../../../../environment/environment';
import { MerchantsService } from '../../../services/merchants/merchants.service';
import { v4 as uuidv4 } from 'uuid';
import { catchError, EMPTY, finalize, forkJoin, Observable, tap } from 'rxjs';
import { HelpersService } from '../../../services/shared/helpers.service';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { AccountLookup, MerchantLabels, MerchantPayment, Subsidiary, SystemSettings, SubApplication } from '../../../types/general';
import { AccountsService } from '../../../services/accounts/accounts.service';
import { PaymentMethodsService } from '../../../services/payment-methods/payment-methods.service';
import { TransactionsService } from '../../../services/transactions/transactions.service';
import { SettingsService } from '../../../services/settings/settings.service';
import { BanksService } from '../../../services/banks/banks.service';
import { ChequesService } from '../../../services/cheques/cheques.service';
import { GlobalsService } from '../../../services/shared/globals.service';

@Component({
  selector: 'app-transactions-till',
  imports: [CommonModule, TabsComponent, TabComponent, StepsComponent, StepDirective, RouterModule, SelectComponent, FormsModule, ReactiveFormsModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './transactions-till.component.html',
  styleUrl: './transactions-till.component.css'
})
export class TransactionsTillComponent {
  transactionsForm!: FormGroup;
  payerForm!: FormGroup;
  paymentForm!: FormGroup
  chequePaymentForm!: FormGroup

  constructor(
    private merchantsService: MerchantsService,
    private helpers: HelpersService,
    private accountsService: AccountsService,
    private paymentMethodsService: PaymentMethodsService,
    private transactionsService: TransactionsService,
    private banksService: BanksService,
    private chequesService: ChequesService,
    private globalsService: GlobalsService,
    private formBuilder: FormBuilder,
    private router: Router
  ) {
    this.transactionsForm = this.formBuilder.group({
      transactions: this.formBuilder.array([
        this.newTransaction()
      ])
    });

    this.payerForm = this.newPayer()

    this.paymentForm = this.newPayment()
    this.chequePaymentForm = this.newChequePayment()

    this.phoneCodeDropdownOptions = this.helpers.getPhoneCodes()

    this.settings = this.globalsService.getSettings()
    this.transactionsMaxCount = this.settings.maximumNumberOfTransactionsInOnePosting;
    this.defaultCurrency = this.settings.defaultCurrency;
    this.defaultSegmentCode = this.settings.defaultSegmentCode
    this.defaultPhoneCode = this.settings.defaultCountryCode
  }

  currentStep: number = 0
  stepCount: number = 5
  breadcrumbs: string[] = []

  selectedMerchant = ''
  isFetchingMerchant = false
  isMerchantValid = true

  // Settings related properties
  isFetchingSettings = false
  defaultCurrency = ''
  defaultPhoneCode = '233'
  phoneCodeDropdownOptions: any
  currencyDropdownOptions: any[] = [
    { label: 'USD', value: 'USD' },
    { label: 'GHS', value: 'GHS' },
    { label: 'GBP', value: 'GBP' },
    { label: 'NGN', value: 'NGN' },
    { label: 'KES', value: 'KES' },
    { label: 'TZS', value: 'TZS' },
    { label: 'RWF', value: 'RWF' },
    { label: 'ZAR', value: 'ZAR' }
  ]
  settings!: SystemSettings
  idTypeDropdownOptions: any[] = [
    { label: "Ghana Card", value: 'Ghana Card' }
  ]


  // Payment related properties
  selectedPayment = ''
  selectedPetraPayment = ''
  isSelectedPetraPaymentValid = true
  allPayments: any[] = []
  targetPayment!: MerchantPayment
  isFetchingPayment = false
  isPaymentValid = true
  minimumInitialPayment = {
    required: false,
    percentage: 0.0,
  }

  isFetchingMerchantLabels = false

  // Subsidiaries related properties
  isFetchingSubsidiaries = false
  paymentSubsidiaries!: Subsidiary[]
  paymentSubsidiaryOptions: any[] = []

  newTransactionSubsidiary(): FormGroup {
    const group = this.formBuilder.group({
      traceID: [`${Math.random() * 1_000}`],
      firstName: ["", Validators.required],
      lastName: ["", Validators.required],
      phoneNumber: ["", Validators.required],
      email: ["", Validators.email],
      subsidiary: this.formBuilder.group({
        id: ["", Validators.required],
        application: this.formBuilder.group({
          id: ["", Validators.required],
          form: this.formBuilder.array([])
        })
      })
    })

    return group
  }

  targetSubsidiaries: Map<number, Subsidiary> = new Map<number, Subsidiary>();
  targetSubsidiaryApplicationOptions: Map<number, any[]> = new Map<number,  any>();
  targetSubsidiaryApplication: Map<number, SubApplication> = new Map<number,  SubApplication>();

  // Dropdown options
  dropdownAttributes = { 
    'height': '48px',
    'class': 'select-small bg-transparent',
    'searchable': 'true', 
    'dropdown-width': 'max(100%, max-content)' 
  }
  merchantDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': 'Select Merchant',
  }

  paymentDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': 'Select Payment',
  }

  paymentMethodDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': 'Select payment method',
  }

  currencyDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': '',
    'searchable': 'false',
    'disabled': 'true'
  }

  phoneCodeDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': '',
    'searchable': 'true',
    'class': 'select-small bg-muted',
    'dropdown-width': '350px'
  }

  idTypeDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': '',
    'searchable': 'false',
  }

  banksDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': 'Select bank',
    'searchable': 'false',
  }

  paymentSubsidiaryDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': 'Select a Subsidiary',
  }

  subsidiaryApplicationDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': 'Select an Application',
  }

  lookupInvoicesDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': 'Select Invoice',
    'searchable': 'false',
    'dropdown-width': '100%',
    'fixed-dropdown': 'true'
  }

  lookupPaymentsDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': 'Select payment',
    'searchable': 'false',
    'dropdown-width': '100%',
    'fixed-dropdown': 'true'
  }

  formFieldDropdownAttributes = (field: string) => ({
    ...this.dropdownAttributes,
    'placeholder': 'Select ' + field,
  })

  merchantDropdownOptions: any = []
  paymentDropdownOptions: any = []
  merchantLabels?: MerchantLabels

  defaultHeader = {}

  newTransaction = (): FormGroup => {
    const group = this.formBuilder.group({
      accountNumber: ["", Validators.required],
      accountName: ["", Validators.required],
      description: ["", Validators.required],
      amountPaid: ["", Validators.required],
      amountDue: [0, Validators.required],
      currency: [""],
      narration: [""],
      options: this.formBuilder.group({
        optionalField1: ["", Validators.required],
        optionalField2: ["", Validators.required],
        optionalField3: ["", Validators.required],
        optionalField4: ["", Validators.required],
        optionalField5: ["", Validators.required],
        optionalField6: ["", Validators.required],
        optionalField7: ["", Validators.required],
        optionalField8: ["", Validators.required],
        optionalField9: ["", Validators.required],
        optionalField10: ["", Validators.required]
      }),
      subsidiaries: this.newTransactionSubsidiary(),
      subsidiariesFlow: ['INVOICE'],
      initialMinimumPaymentMade: [true]
    })

    group.get('amountPaid')?.valueChanges.subscribe(() => {
      group.setValidators(
        this.AmountPaidValidator(
          this.targetPayment?.partPaymentAllowed || false,
          this.minimumInitialPayment
        )
      );
      group.updateValueAndValidity({ emitEvent: false });

      // Update totalAmount
      this.calculateTotalAmount()
    })

    return group;
  }

  get transactions(): FormArray {
    return this.transactionsForm.get('transactions') as FormArray;
  }

  totalAmount: number = 0.0;

  transactionsMaxCount = 1
  targetTransactionToDelete: number = -1

  lookupAccountResponses: Map<number, AccountLookup> = new Map<number, AccountLookup>();
  lookupAccountLoadingStates: Map<number, boolean> = new Map<number, boolean>();
  createInvoiceLoadingStates: Map<number, boolean> = new Map<number, boolean>();
  amountPaidErrors: Map<number, object> = new Map<number, object>();
  targetTransactionLookupIndex: number = -1;
  targetTransactionLookupInvoiceOptions: any = []
  targetTransactionLookupPaymentOptions: any = []
  targetTransactionLookupInvoice: string = '';

  // Payer info
  newPayer = (): FormGroup => {
    const group = this.formBuilder.group({
      name: ["", Validators.required],
      phone: ["", [Validators.required, Validators.pattern(/^0\d{9}$/)]],
      phoneNumber: [""],
      email: ["", this.MultiEmailValidator],
      idType: ["", Validators.required],
      idNumber: ["", Validators.required],
      isAccountHolder: [false],
      bankAccountNumber: [""],
      segmentCode: [this.defaultSegmentCode],
      accountName: [""]
    })


    group.get('phone')?.valueChanges.subscribe((phone: any) => {
      const sanitizedPhone = phone?.trim();
      if (sanitizedPhone?.startsWith('0') && sanitizedPhone.length > 1) {
        const withoutZero = sanitizedPhone.slice(1);
        group.get('phoneNumber')?.setValue(`${this.defaultPhoneCode}${withoutZero}`, { emitEvent: false });
      } else {
        group.get('phoneNumber')?.reset('', { emitEvent: false });
      }
    });

    group.get('isAccountHolder')?.valueChanges.subscribe((isHolder: any) => {
      const accountControl = group.get('bankAccountNumber');
      if (isHolder) {
        accountControl?.reset('', { emitEvent: false });
        group.get('segmentCode')?.setValue(this.defaultSegmentCode)
        group.get('accountName')?.setValue('')
        accountControl?.setValidators(Validators.required);
      } else {
        accountControl?.clearValidators();
      }
      accountControl?.updateValueAndValidity();
    })

    return group
  }

  isLoadingPayerBankAccountNumber: boolean = false
  defaultSegmentCode = "NON STANBIC ACCOUNT HOLDER"
  defaultSegmentCodeToggleMessage = "Is the customer a bank account holder?"

  // Payment methods
  paymentMethodDropdownOptions: [] = []
  allFundingMethods: any = []
  isPaymentMethodValid = true
  selectedPaymentMethod = ""

  isCustomerBankAccountVerified = false
  isCustomerChequeVerified = false
  isVerifyingCheque = false

  hasChequeFundingMethod = false
  supportsChequeForAccountLookups = true

  fundingMethods = {
    cash: "CASH",
    cheque: "CHEQUE",
    fundsTransfer: "FUNDS_TRANSFER",
    mobileMoney: "MOBILE_MONEY",
    online: "ONLINE",
    vodafoneCash: "VODAFONE_CASH",
    airtelTigoMomo: "AIRTEL_TIGO_MOMO"
  }

  newPayment = (): FormGroup => {
    const group = this.formBuilder.group({
      phone: ["", [Validators.required, Validators.pattern(/^0\d{9}$/)]],
      phoneNumber: [""],
      authenticationToken: []
    })

    group.get('phone')?.valueChanges.subscribe((phone: any) => {
      const sanitizedPhone = phone?.trim();
      if (sanitizedPhone?.startsWith('0') && sanitizedPhone.length > 1) {
        const withoutZero = sanitizedPhone.slice(1);
        group.get('phoneNumber')?.setValue(`${this.defaultPhoneCode}${withoutZero}`, { emitEvent: false });
      } else {
        group.get('phoneNumber')?.reset('', { emitEvent: false });
      }
    });

    return group
  }

  newChequePayment = (): FormGroup => {
    const group = this.formBuilder.group({
      chequeNumber: ["", Validators.required],
      chequeSortCode: ["", Validators.required],
      chequeAccountNumber: ["", Validators.required]
    })

    return group
  }

  isCreatingTransaction = false
  isExpanded = false

  // Banks
  banksDropdownOptions: [] = []
  bankNameCodeMap: Map<string, string> = new Map()
  isBankValid = true
  selectedBank = ""

  transactionReceiptNumbers = []

  ngOnInit() {
    // Fetch merchants, banks and funding methods from the API
    this.fetchMerchants()
    this.getFundingMethods()
    this.getBanks()
  }

  prevStep() {
    if (this.currentStep > 0) {
      this.currentStep--;

      if (this.currentStep === 0) {
        this.breadcrumbs = []
      }

      if (this.currentStep === 1) {
        this.breadcrumbs = [this.breadcrumbs[0]]
      }

      if (this.currentStep === 5) {
        const bankAccountNumberControls = this.payerForm.get("bankAccountNumber")
        const isAccountHolderControls = this.payerForm.get("isAccountHolder")

        if (isAccountHolderControls?.value === false) {
          bankAccountNumberControls?.clearValidators()
        }

        this.isCustomerBankAccountVerified = false
        this.isCustomerChequeVerified = false
      }

    }
  }
  
  nextStep() {
    if (this.currentStep < this.stepCount) {

      if (this.currentStep === 0) {
        // Perform validation for step 1
        if (!this.selectedMerchant) {
          this.isMerchantValid = false
          return
        } else {
          // Fetch payments and labels for the selected merchant
          forkJoin([
            this.fetchMerchantPayments$(),
            this.fetchMerchantLabels$()
          ]).subscribe(() => {
            this.isMerchantValid = true;
            this.isPaymentValid = true;
            // Reset the selected payment
            this.selectedPayment = '';
            // Reset the transactions for the new step
            this.clearTransactions()

            // Skip payment step if there is only one payment or its a petra flow
            const isPetraFlow = this.allPayments.some(item => item.paymentFlow === 'PETRA')
            if ((this.allPayments.length === 1 && this.allPayments[0]?.active) || isPetraFlow) {
              this.targetPayment = this.allPayments[0];
              this.selectedPayment = this.allPayments[0]?.id || ''

              this.setMinimumInitialPayment()

              // Fetch subsidiaries if the payment flow is "SUBSIDIARIES"
              if (this.targetPayment.paymentFlow === 'SUBSIDIARIES') {
                this.fetchSubsidiaries$().subscribe(() => {
                  this.currentStep++
                })
              } else {
                this.currentStep++;
              }
            }

            this.currentStep++;
          });
        }
      } else if (this.currentStep === 1) {
        // Perform validation for payment
        if (!this.selectedPayment) {
          this.isPaymentValid = false
          return
        } else {
          this.targetPayment = this.allPayments.find(payment => payment.id === this.selectedPayment);

          this.setMinimumInitialPayment()

          // Fetch subsidiaries if the payment flow is "SUBSIDIARIES"
          if (this.targetPayment.paymentFlow === 'SUBSIDIARIES') {
            this.fetchSubsidiaries$().subscribe(() => {
              this.currentStep++
            })
          } else {
            this.currentStep++;
          }

          this.clearTransactions()        
        }
      } else if (this.currentStep === 2) {
        // Perform validation on transactions
        this.transactions.controls.forEach((transactionGroup: AbstractControl, index) => {
          const transaction = transactionGroup as FormGroup;

          const options = transaction.get('options') as FormGroup;
          const subsidiaries = transaction.get('subsidiaries');

          // Compute support cheque value
          const lookupResponse = this.lookupAccountResponses.get(index)
          if (lookupResponse?.options) {
            this.supportsChequeForAccountLookups = this.supportsChequeForAccountLookups && (lookupResponse.options?.supportsCheque ?? true)
          } else {
            this.supportsChequeForAccountLookups = this.supportsChequeForAccountLookups && true
          }

          if (this.targetPayment.enableLookup) {
            if (!this.merchantLabels?.options?.lookup?.optionalField1?.showToTeller) {
              options.get('optionalField1')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.lookup?.optionalField2?.showToTeller) {
              options.get('optionalField2')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.lookup?.optionalField3?.showToTeller) {
              options.get('optionalField3')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.lookup?.optionalField4?.showToTeller) {
              options.get('optionalField4')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.lookup?.optionalField5?.showToTeller) {
              options.get('optionalField5')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.lookup?.optionalField6?.showToTeller) {
              options.get('optionalField6')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.lookup?.optionalField7?.showToTeller) {
              options.get('optionalField7')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.lookup?.optionalField8?.showToTeller) {
              options.get('optionalField8')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.lookup?.optionalField9?.showToTeller) {
              options.get('optionalField9')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.lookup?.optionalField10?.showToTeller) {
              options.get('optionalField10')?.clearValidators();
            }
          } else {
            if (!this.merchantLabels?.options?.nonLookup?.optionalField1?.showToTeller) {
              options.get('optionalField1')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.nonLookup?.optionalField2?.showToTeller) {
              options.get('optionalField2')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.nonLookup?.optionalField3?.showToTeller) {
              options.get('optionalField3')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.nonLookup?.optionalField4?.showToTeller) {
              options.get('optionalField4')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.nonLookup?.optionalField5?.showToTeller) {
              options.get('optionalField5')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.nonLookup?.optionalField6?.showToTeller) {
              options.get('optionalField6')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.nonLookup?.optionalField7?.showToTeller) {
              options.get('optionalField7')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.nonLookup?.optionalField8?.showToTeller) {
              options.get('optionalField8')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.nonLookup?.optionalField9?.showToTeller) {
              options.get('optionalField9')?.clearValidators();
            }
            if (!this.merchantLabels?.options?.nonLookup?.optionalField10?.showToTeller) {
              options.get('optionalField10')?.clearValidators();
            }
          }

          // Skip description & amountDue validation if enableLookup is false
          if (this.targetPayment.enableLookup === false) {
            if (!transaction.contains('description')) {
              transaction.addControl('description', new FormControl(''));
            }
            transaction.get('description')?.clearValidators();
            transaction.get('description')?.updateValueAndValidity();
            
            transaction.get('amountDue')?.clearValidators();
          }

          if (this.targetPayment.paymentFlow === "PETRA") {
            transaction.get('description')?.clearValidators();
            transaction.get('description')?.updateValueAndValidity();
          }

          if (this.targetPayment.paymentFlow !== "SUBSIDIARIES") {
            if (subsidiaries) {
              this.clearAllValidators(subsidiaries);
            }
          } else {
            Object.values(options.controls).forEach(control => control.clearValidators());
          }

          Object.values(options.controls).forEach(control => control.updateValueAndValidity());

          transaction.markAllAsTouched();
          transaction.updateValueAndValidity();

          // const invalidFields = this.getInvalidControls(transaction);
          // console.log(invalidFields, '------------->')
        })

        if (this.transactions.valid) {
          const accountNumbers = this.transactions.controls.map(transaction =>
            transaction.get('accountNumber')?.value?.trim()
          );

          const duplicates = accountNumbers.filter((item, index) =>
            item && accountNumbers.indexOf(item) !== index
          );

          const accountNumberAlias = this.merchantLabels?.accountNumber?.alias || 'Account Number'

          if (duplicates.length > 0) {
            this.helpers.triggerToast(
              `Duplicate ${accountNumberAlias} detected. Please ensure each transaction has a unique ${accountNumberAlias}.`, "Warning!", "warning"
            );
            return;
          }

          // Validate uniqueness of the lookupAccountResponses
          const lookupAccountKeys = Array.from(this.lookupAccountResponses.values()).map(lookup => ({
            accountNumber: lookup.accountNumber?.trim(),
            accountBalance: lookup.accountBalance?.toString().trim(),
            description: lookup.description?.trim(),
            accountName: lookup.accountName?.trim()
          }));
          
          const lookupDuplicates = lookupAccountKeys.filter((item, index) => {
            if (!item.accountNumber || !item.accountBalance || !item.description || !item.accountName) {
              return false;
            }
            
            return lookupAccountKeys.findIndex(other => 
              other.accountNumber === item.accountNumber &&
              other.accountBalance === item.accountBalance &&
              other.description === item.description &&
              other.accountName === item.accountName
            ) !== index;
          });
          
          if (lookupDuplicates.length > 0) {
            this.helpers.triggerToast(
              `Duplicate account lookup entries detected.`,
              "Warning!",
              "warning"
            );
            return;
          }

          // Set default payer details if payment is subsidiaries
          if (this.targetPayment.paymentFlow === "SUBSIDIARIES") {
            const firstSubsidiaryTransaction = this.transactions.at(0)
            if (firstSubsidiaryTransaction) {
              const firstName = String(firstSubsidiaryTransaction.get(`subsidiaries.firstName`)?.value).trim() || ""
              const lastName = String(firstSubsidiaryTransaction.get(`subsidiaries.lastName`)?.value).trim() || ""
              const phone = String(firstSubsidiaryTransaction.get(`subsidiaries.phoneNumber`)?.value).trim() || ""
              const email = String(firstSubsidiaryTransaction.get(`subsidiaries.email`)?.value).trim() || ""
              this.payerForm.get('name')?.setValue(`${firstName} ${lastName}`)
              this.payerForm.get('phone')?.setValue(phone)
              this.payerForm.get('email')?.setValue(email)
            }
          }

          // Update payment methods based supportsChequeForAccountLookup and transactions length
          if (!this.supportsChequeForAccountLookups) {
            this.addChequeToOptions(false);
          } else {
            this.addChequeToOptions(this.transactions.length <= 1);
          }

          this.currentStep++;
        } else {
          this.helpers.triggerToast("Please ensure all required fields are completed before proceeding to the next step.", "Warning!", "warning")
        }

      } else if (this.currentStep === 3) {
        this.payerForm.markAllAsTouched();
        this.payerForm.updateValueAndValidity();

        if (this.payerForm.valid) {

          if (this.payerForm.get('isAccountHolder')?.value) {
            if (this.payerForm.get('segmentCode')?.value === this.defaultSegmentCode) {
              this.helpers.triggerToast("Please ensure customer bank account is verified before proceeding to the next step.", "Warning!", "warning")
              return
            } else {
              this.currentStep++;
            }
          } else {
            this.currentStep++;
          }

        } else {
          this.helpers.triggerToast("Please ensure all required fields are completed before proceeding to the next step.", "Warning!", "warning")
        }

      } else if (this.currentStep === 4) {
        // Reset selected payment method
        this.selectedPaymentMethod = ''
        this.isPaymentMethodValid = true

        this.currentStep++;

      } else {
        this.currentStep++;
      }

    }
  }

  setMinimumInitialPayment() {
    if (this.targetPayment) {
      if (parseFloat(this.targetPayment.initialMinimumPercentage.toString()) > 0.0) {
        this.minimumInitialPayment.required = true;
        this.minimumInitialPayment.percentage = parseFloat(
          this.targetPayment.initialMinimumPercentage.toString()
        );
      }

      // Set breadcumb for payment
      this.breadcrumbs[1] = this.targetPayment.name;

      // Allow selection of currency for payments with enableLookup false
      if (this.targetPayment.enableLookup === false) {
        this.currencyDropdownAttributes = {
          ...this.dropdownAttributes,
          'placeholder': '',
          'searchable': 'false',
        } as any
      } else {
        this.currencyDropdownAttributes = {
          ...this.dropdownAttributes,
          'placeholder': '',
          'searchable': 'false',
          'disabled': 'true'
        }
      }

    }
  }

  onPaymentMethodChange(event: any) {
    const value = event?.detail?.value || ''
    this.isCustomerBankAccountVerified = false
    this.isCustomerChequeVerified = false
  }

  clearAllValidators(control: AbstractControl) {
    if (control instanceof FormGroup || control instanceof FormArray) {
      Object.values(control.controls).forEach(childControl => {
        this.clearAllValidators(childControl);
      });
    }
  
    control.clearValidators();
    control.updateValueAndValidity();
  }

  getInvalidControls(form: FormGroup | FormArray, pathPrefix = ''): string[] {
    const invalidControls: string[] = [];
  
    Object.keys(form.controls).forEach(key => {
      const control = form.get(key);
  
      if (control instanceof FormGroup || control instanceof FormArray) {
        const nestedInvalids = this.getInvalidControls(control, `${pathPrefix}${key}.`);
        invalidControls.push(...nestedInvalids);
      } else if (control && control.invalid) {
        invalidControls.push(`${pathPrefix}${key}`);
      }
    });
  
    return invalidControls;
  }

  private calculateTotalAmount(): void {
    const controls = this.transactions.controls;
    this.totalAmount = controls.reduce((sum, group) => {
      const val = parseFloat(group.get('amountPaid')?.value);
      return sum + (isNaN(val) ? 0 : val);
    }, 0);
  }

  clearTransactions = () => {
    this.transactions.clear();
    this.payerForm.reset();
    this.chequePaymentForm.reset();
    this.paymentForm.reset();
    this.transactions.push(this.newTransaction());
    this.lookupAccountResponses.clear();
    this.lookupAccountLoadingStates.clear();
    this.targetTransactionLookupIndex = -1;
    this.targetTransactionLookupInvoiceOptions = [];
    this.targetTransactionLookupPaymentOptions = [];
    this.targetTransactionLookupInvoice = '';
    this.totalAmount = 0.0
    this.selectedPetraPayment = ''
    this.isSelectedPetraPaymentValid = true
    this.selectedPaymentMethod = ''
    this.isPaymentMethodValid = true
    this.isCustomerBankAccountVerified = false
    this.isCustomerChequeVerified = false
    this.supportsChequeForAccountLookups = true
    this.transactionReceiptNumbers = []
  }

  openDeleteTransactionPopup(selector: string, transactionIndex: number) {
    this.targetTransactionToDelete = transactionIndex
    this.helpers.triggerPopup(selector)
  }

  addTransaction() {
    if (this.transactions.length < this.transactionsMaxCount) {
      this.transactions.push(this.newTransaction())
    }

    // Scroll to the newly added transaction
    setTimeout(() => {
      const transactionElement = document.querySelector(`#detail-container details:nth-child(${this.transactions.length})`);
      if (transactionElement) {
        transactionElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 0)

    if (this.targetPayment.paymentFlow === "SUBSIDIARIES") {
      this.syncFromFirst("firstName")
      this.syncFromFirst("lastName")
      this.syncFromFirst("phoneNumber")
      this.syncFromFirst("email")
    }
  }

  deleteTransaction() {
    if (this.targetTransactionToDelete >= 0 && this.targetTransactionToDelete < this.transactions.length) {
      this.transactions.removeAt(this.targetTransactionToDelete);
      this.targetTransactionToDelete = -1
      this.calculateTotalAmount()
    }
  }

  addChequeToOptions(shouldAdd: boolean) {
    if (shouldAdd) {
      this.paymentMethodDropdownOptions = this.allFundingMethods?.map((item: any) => {
        return {
          label: item?.name,
          value: item?.keyword
        }
      })
    } else {
      this.paymentMethodDropdownOptions = this.allFundingMethods?.filter((item: any) => item?.keyword !== this.fundingMethods.cheque)?.map((item: any) => {
        return {
          label: item?.name,
          value: item?.keyword
        }
      })
    }
  }

  resetTransaction(transactionIndex: number): void {
    if (transactionIndex >= 0 && transactionIndex < this.transactions.length) {
      const transaction = this.transactions.at(transactionIndex) as FormGroup;
      
      transaction.reset();
      
      transaction.patchValue({
        accountNumber: '',
        accountName: '',
        description: '',
        amountPaid: 0,
        amountDue: 0,
        currency: '',
        narration: '',
        options: {
          optionalField1: '',
          optionalField2: '',
          optionalField3: '',
          optionalField4: '',
          optionalField5: '',
          optionalField6: '',
          optionalField7: '',
          optionalField8: '',
          optionalField9: '',
          optionalField10: ''
        }
      });
      
      transaction.markAsUntouched();
      transaction.markAsPristine();
    }
  }

  fetchMerchants() {
    this.isFetchingMerchant = true

    this.merchantsService
      .getMerchants( `${environment.ICOLLECT_API_URL}/merchants?traceId=${uuidv4()}`, {
        headers: this.defaultHeader,
      }).pipe(
        catchError((error) => {
          this.helpers.triggerToast(error?.error?.data?.uiMessage, "Merchants", "error")
          this.isFetchingMerchant = false

          return EMPTY
        })
      ).subscribe((data: any) => {
        this.merchantDropdownOptions = data?.data?.filter((item: any) => item?.active)?.map((item: any) => {
          return {
            label: item?.name,
            value: item?.namespace
          }
        })
        this.isFetchingMerchant = false

        if (this.merchantDropdownOptions?.length === 0) {
          this.helpers.triggerToast("No active merchants found.", "Merchants", "warning")
        }
      })
  }

  fetchMerchantPayments$(): Observable<any> {
    this.isFetchingPayment = true

    return this.merchantsService
      .getMerchants( `${environment.ICOLLECT_API_URL}/payments?searchBy=merchantNamespace:${this.selectedMerchant}&traceId=${uuidv4()}`, {
        headers: this.defaultHeader,
      }).pipe(
        tap((data: any) => {
          this.allPayments = data?.data || []
          this.paymentDropdownOptions = data?.data?.filter((item: any) => item?.active)?.map((item: any) => {
            return {
              label: item?.name,
              value: item?.id
            }
          })
          this.isFetchingPayment = false

          if (this.paymentDropdownOptions?.length === 0) {
            this.helpers.triggerToast("No active payments found for the selected merchant.", "Merchant Payments", "warning")
          } else {
            this.breadcrumbs = [this.allPayments[0]?.merchantName]
          }
        }),
        catchError((error) => {
          this.helpers.triggerToast(error?.error?.data?.uiMessage, "Merchant Payments", "error")
          this.isFetchingPayment = false

          return EMPTY
        })
      )
  }

  fetchMerchantLabels$(): Observable<any> {
    this.isFetchingMerchantLabels = true

    return this.merchantsService
      .getMerchantLabels( `${environment.ICOLLECT_API_URL}/merchant-labels?searchBy=merchantNamespace:${this.selectedMerchant}&traceId=${uuidv4()}`, {
        headers: this.defaultHeader,
      }).pipe(
        tap((data: any) => {
          this.merchantLabels = data?.data?.[0]
          this.isFetchingMerchantLabels = false

          if (!this.merchantLabels) {
            this.helpers.triggerToast("No labels found for the selected merchant.", "Merchant Labels", "warning")
          } else {
            this.breadcrumbs = [this.merchantLabels?.merchantName]
          }
        }),
        catchError((error) => {
          this.helpers.triggerToast(error?.error?.data?.uiMessage, "Merchant Labels", "error")
          this.isFetchingMerchantLabels = false

          return EMPTY
        })
      )

  }

  fetchSubsidiaries$(): Observable<any> {
    this.isFetchingSubsidiaries = true

    return this.accountsService
      .getSubsidiaries( `${environment.ICOLLECT_API_URL}/subsidiaries/${this.selectedMerchant}/${this.selectedPayment}?traceId=${uuidv4()}`, {
        headers: this.defaultHeader,
      }).pipe(
        tap((data: any) => {
          this.paymentSubsidiaries = data?.data || []
          this.isFetchingSubsidiaries = false

          this.paymentSubsidiaryOptions = data?.data?.map((item: any) => {
            return {
              label: item?.name,
              value: item?.id
            }
          })

        }),
        catchError((error) => {
          this.helpers.triggerToast(error?.error?.data?.uiMessage, "Merchant Subsidiary", "error")
          this.isFetchingSubsidiaries = false

          return EMPTY
        })
      )

  }

  getFundingMethods(){
    let url = `${environment.ICOLLECT_API_URL}/funding-methods?traceId=${uuidv4()}&searchBy=active:true`
    this.paymentMethodsService.getPaymentMethods(url, {
      headers: this.defaultHeader,
    }).pipe(
      catchError((error) => {
        this.helpers.triggerToast(error?.error?.data?.uiMessage, "Funding Methods", "error")
        return EMPTY
      })
    ).subscribe((data: any) => {
        const filteredData = data?.data?.filter((item: any) => item?.showToTeller)
        this.allFundingMethods = filteredData || []
        this.paymentMethodDropdownOptions = filteredData?.map((item: any) => {
          if (item?.keyword === this.fundingMethods.cheque) {
            this.hasChequeFundingMethod = true
          }
          return {
            label: item?.name,
            value: item?.keyword
          }
        })
      }      
    )
  }

  getBanks(){
    let url = `${environment.ICOLLECT_API_URL}/banks?traceId=${uuidv4()}&searchBy=active:true`
    this.banksService.getBanks(url, {
      headers: this.defaultHeader,
    }).pipe(
      catchError((error) => {
        this.helpers.triggerToast(error?.error?.data?.uiMessage, "Banks", "error")
        return EMPTY
      })
    ).subscribe((data: any) => {
        this.banksDropdownOptions = data?.data?.map((item: any) => {
          this.bankNameCodeMap.set(item?.name, item?.code)
          return {
            label: item?.name,
            value: item?.name
          }
        })
      }      
    )
  }

  toggleExpand() {
    this.isExpanded = !this.isExpanded
  }

  isAnyLoading(item: Map<number, boolean>) {
    return Array.from(item.values()).some(value => value === true)
  }

  isFieldInvalid(transactionIndex: number, fieldName: string): boolean {
    const transaction = this.transactions.at(transactionIndex) as FormGroup;
    const field = transaction.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  isPayerFormInvalid(fieldName: string) {
    const field = this.payerForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  getPayerFormError(fieldName: string, errorType: string): boolean {
    const field = this.payerForm.get(fieldName);
    return !!(field && field.errors && field.errors[errorType]);
  }

  isPaymentFormInvalid(fieldName: string) {
    const field = this.paymentForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  getPaymentFormError(fieldName: string, errorType: string): boolean {
    const field = this.paymentForm.get(fieldName);
    return !!(field && field.errors && field.errors[errorType]);
  }

  isChequePaymentFormInvalid(fieldName: string) {
    const field = this.chequePaymentForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  getChequePaymentFormError(fieldName: string, errorType: string): boolean {
    const field = this.chequePaymentForm.get(fieldName);
    return !!(field && field.errors && field.errors[errorType]);
  }
  
  getFieldError(transactionIndex: number, fieldName: string, errorType: string): boolean {
    const transaction = this.transactions.at(transactionIndex) as FormGroup;
    const field = transaction.get(fieldName);
    return !!(field && field.errors && field.errors[errorType]);
  }

  isFormFieldInvalid(i: number, j: number): boolean {
    const field = this.getApplicationFormArray(i).at(j).get('value');
    return !!(field && field.invalid && (field.dirty || field.touched));
  }
  
  getFormFieldError(i: number, j: number, errorKey: string): boolean {
    const field = this.getApplicationFormArray(i).at(j).get('value');
    return !!(field && field.hasError(errorKey));
  }

  stringify(value: any): string {
    return JSON.stringify(value);
  }

  onInvoiceNumberChange(event: any) {
    const value = event.detail.value || '';
    this.transactions.at(this.targetTransactionLookupIndex)?.get('accountNumber')?.setValue(value);
    this.onAccountNumberChange(this.targetTransactionLookupIndex);
  }

  onPaymentChange(event: any) {
    const value = event.detail.value || '';

    this.selectedPetraPayment = value
    
    this.targetPayment = this.allPayments.find((item: any) => item?.id === value)
    this.selectedPayment = value
    // Set breadcumb for payment
    this.breadcrumbs[1] = this.targetPayment.name;
  }

  onSubsidiaryChange(index: number, event: any): void {
    let value = event?.detail?.value || ''
    this.transactions.at(index)
      .get('subsidiaries.subsidiary.id')
      ?.setValue(value);

    const targetSubsidiary = this.paymentSubsidiaries.find(item => item.id === value) as Subsidiary;
    this.targetSubsidiaries.set(index, targetSubsidiary)
    
    const applications = targetSubsidiary?.applications?.map(item => {
      return {
        label: item?.name,
        value: item?.id
      }
    })

    if (applications) {
      this.targetSubsidiaryApplicationOptions.set(index, applications)
    } else {
      this.targetSubsidiaryApplicationOptions.set(index, [])
    }

    // Reset application form controls if set
    this.onApplicationChange(index, { detail: { value: '' } })
    
  }

  onApplicationChange(index: number, event: any): void {
    let value = event?.detail?.value || ''
    this.transactions.at(index)
      .get('subsidiaries.subsidiary.application.id')
      ?.setValue(value);

    const targetApplication = this.targetSubsidiaries.get(index)?.applications.find(item => item.id === value)

    if (targetApplication) {
      this.targetSubsidiaryApplication.set(index, targetApplication)

      const formFields = targetApplication.formFields || []
      const formArray = this.transactions.at(index).get('subsidiaries.subsidiary.application.form') as FormArray;
      formArray.clear();

      formFields.forEach(item => {
        const validators = [];

        if (item.required) {
          validators.push(Validators.required);
        }

        const type = item.type;

        if (type === 'alphanumeric') {
          validators.push(Validators.pattern(/^[a-zA-Z0-9]*$/));
        }

        if (type === 'alpha_dash') {
          validators.push(Validators.pattern(/^[a-zA-Z0-9_-]*$/));
        }

        if (type.startsWith('date:yyyy-mm')) {
          validators.push(Validators.pattern(/^\d{4}-(0[1-9]|1[0-2])$/));
        }

        if (type.startsWith('in:')) {
          const allowedValues = type.substring(3).split(',').map(v => v.trim());
          validators.push(this.inListValidator(allowedValues));
        }

        let possibleValues: any = []
        if (item.possibleValues.length) {
          possibleValues = item.possibleValues.map(value => ({ label: value, value }))
        }


        const fieldGroup = new FormGroup({
          id: this.formBuilder.control(item.id),
          name: this.formBuilder.control(item.name),
          value: this.formBuilder.control('', validators),
          possibleValues: this.formBuilder.control(possibleValues)
        });

        formArray.push(fieldGroup);
      })

    }
    
  }

  inListValidator(allowedValues: string[]): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      return allowedValues.includes(control.value) ? null : { inList: { allowedValues } };
    };
  }

  toggleInvoiceFlow(index: number, value: string) {
    const formFieldControl = this.transactions.at(index).get(`subsidiariesFlow`);
    if (formFieldControl) {
      formFieldControl.setValue(value);
    }
  }

  syncFromFirst(key: string) {
    const firstValue = this.transactions.at(0)?.get(`subsidiaries.${key}`)?.value;
    for (let i = 1; i < this.transactions.length; i++) {
      this.transactions.at(i)?.get(`subsidiaries.${key}`)?.setValue(firstValue);
    }
  }

  generateInvoice(index: number) {
    this.targetTransactionLookupIndex = index;
    const transactionGroup = this.transactions.at(index) as FormGroup;
    const subsidiariesGroup = transactionGroup.get('subsidiaries') as FormGroup;

    let hasInvalidField = false;

    Object.keys(subsidiariesGroup.controls).forEach(key => {
      const control = subsidiariesGroup.get(key);

      control?.markAllAsTouched();
      control?.updateValueAndValidity();

      if (control && control.invalid) {
        hasInvalidField = true;
      }
    });

    if (hasInvalidField) {
      return;
    }

    // Reset account number when user attempts to generate invoice
    transactionGroup.patchValue({
      accountNumber: ''
    })

    const subsidiaryValue = subsidiariesGroup.value

    const subsidiaryValues = {
      ...subsidiaryValue,
      traceID: uuidv4(),
      subsidiary: {
        ...subsidiaryValue.subsidiary,
        application: {
          ...subsidiaryValue.subsidiary.application,
          form: subsidiaryValue.subsidiary.application.form.map(
            ({ id, value }: any) => ({ id, value })
          )
        }
      }
    };

    this.createInvoiceLoadingStates.set(index, true);

    this.accountsService
      .createInvoice(`${environment.ICOLLECT_API_URL}/subsidiaries/${this.selectedMerchant}/${this.selectedPayment}/invoice?traceId=${uuidv4()}`, subsidiaryValues, {
        headers: this.defaultHeader,
      }).pipe(
        catchError((error) => {
          this.helpers.triggerToast(error?.error?.data?.uiMessage, `Transaction #${index + 1} Invoice Lookup`, "error")
          this.createInvoiceLoadingStates.set(index, false);

          return EMPTY
        })
      ).subscribe((data: any) => {
        this.lookupAccountResponses.set(index, data?.data || {})
        this.createInvoiceLoadingStates.set(index, false);

        if (data?.data) {
          transactionGroup.patchValue({
            accountNumber: data?.data?.invoiceNumber || '',
            accountName: data.data.accountName || '',
            description: data.data.description || '',
            amountDue: data.data.accountBalance || 0,
            currency: data.data.currency || '',
            amountPaid: data.data.accountBalance || 0,
            initialMinimumPaymentMade: data.data.options?.initialMinimumPaymentMade ?? true
          });

          if (data.data.currency) {
            this.defaultCurrency = data.data.currency;
          }

        }

        this.helpers.triggerPopup("#invoice-generated-popup")
      })
  }

  onInvoiceGenerated(index: number) {
    const formFieldControl = this.transactions.at(index).get(`subsidiariesFlow`);
    if (formFieldControl) {
      formFieldControl.setValue('LOOKUP');
    }
  }

  onFormFieldChange(index: number, formIndex: number, event: any): void {
    const formFieldControl = this.transactions.at(index).get(`subsidiaries.subsidiary.application.form.${formIndex}.value`);
    let value = event?.detail?.value || ''
  
    if (formFieldControl) {
      formFieldControl.setValue(value);
    }
  }

  onPayerIdTypeChange(event: any) {
    let value = event?.detail?.value || ''
    this.payerForm.get('idType')?.setValue(value)
  }

  getPayerIdType(): string {
    const control = this.payerForm.get(`idType`);
    return control?.value || '';
  }

  getFormFieldId(index: number, formIndex: number): string {
    const control = this.transactions.at(index).get(`subsidiaries.subsidiary.application.form.${formIndex}.value`);
    return control?.value || '';
  }

  getSubsidiaryId(index: number): string {
    const control = this.transactions.at(index)
      .get('subsidiaries.subsidiary.id');
    return control?.value;
  }

  getApplicationId(index: number): string {
    const control = this.transactions.at(index)
      .get('subsidiaries.subsidiary.application.id');
    return control?.value;
  }

  getApplicationFormArray(transactionIndex: number): FormArray {
    return this.transactions.at(transactionIndex)
      .get('subsidiaries.subsidiary.application.form') as FormArray;
  }
  
  onAccountNumberChange(transactionIndex: number): void {
    const transaction = this.transactions.at(transactionIndex) as FormGroup;
    
    transaction.patchValue({
      accountName: '',
      description: '',
      amountDue: 0,
      amountPaid: '',
      currency: '',
      narration: '',
      options: {
        optionalField1: '',
        optionalField2: '',
        optionalField3: '',
        optionalField4: '',
        optionalField5: '',
        optionalField6: '',
        optionalField7: '',
        optionalField8: '',
        optionalField9: '',
        optionalField10: ''
      }
    });

    transaction.markAsUntouched();
    transaction.markAsPristine();
  }

  onPayerBankAccountNumberChange() {
    this.payerForm.get('segmentCode')?.setValue(this.defaultSegmentCode)
    this.payerForm.get('accountName')?.setValue("")
    this.isCustomerBankAccountVerified = false
  }

  findPayerBankAccount(shouldVerify = false) {
    this.isLoadingPayerBankAccountNumber = true

    const bankAccountNumberControls = this.payerForm.get('bankAccountNumber')
    if (shouldVerify) {
      bankAccountNumberControls?.setValidators(Validators.required);
      bankAccountNumberControls?.markAsTouched()
      bankAccountNumberControls?.updateValueAndValidity()

      if (!bankAccountNumberControls?.valid) {
        this.isLoadingPayerBankAccountNumber = false
        return
      }
    }

    const accountNumber = bankAccountNumberControls?.value
    if (accountNumber && accountNumber?.trim() !== '') {
      this.accountLookUp$(accountNumber).pipe(
        finalize(() => {
          this.isLoadingPayerBankAccountNumber = false;
        })
      ).subscribe((data: any) => {
        this.payerForm.get('segmentCode')?.setValue(data?.data?.accountDescription)
        this.payerForm.get('accountName')?.setValue(data?.data?.accountName)

        if (shouldVerify) {
          this.isCustomerBankAccountVerified = true
        }
      })
    } else {
      this.isLoadingPayerBankAccountNumber = false
    }
  }

  accountLookUp$(bankAccountNumber: string): Observable<any> {
    return this.accountsService.lookupBankAccount(`${environment.ICOLLECT_API_URL}/bank-accounts/${bankAccountNumber}?traceId=${uuidv4()}`, {
      headers: this.defaultHeader,
    }).pipe(
      catchError((error) => {
        this.helpers.triggerToast(error?.error?.data?.uiMessage, "Accounts", "error")
        this.payerForm.get('segmentCode')?.setValue(this.defaultSegmentCode)
        return EMPTY
      }))
  }

  applyPayment(): void {
    if (this.selectedPetraPayment === "") {
      this.isSelectedPetraPaymentValid = false
      return
    }
    const transaction = this.transactions.at(this.targetTransactionLookupIndex) as FormGroup;
    const data = this.lookupAccountResponses.get(this.targetTransactionLookupIndex)

    if (data) {
      transaction.patchValue({
        accountName: data.accountName || '',
        description: data.description || '',
        amountDue: data.accountBalance || 0,
        currency: data.currency || '',
      });
    }

    this.selectedPetraPayment = ""
    this.isSelectedPetraPaymentValid = true

    this.helpers.closePopup("#select-payment-popup")
  }

  findByAccountNumber(transactionIndex: number): void {
    this.targetTransactionLookupIndex = transactionIndex;
    const transaction = this.transactions.at(transactionIndex) as FormGroup;
    const control = transaction.get('accountNumber')
    
    control?.markAsTouched();
    control?.markAsDirty();
    control?.updateValueAndValidity();

    const accountNumber = transaction.get('accountNumber')?.value;
    
    if (accountNumber) {
      this.lookupAccountLoadingStates.set(transactionIndex, true);

      this.accountsService
        .findByAccountNumber(`${environment.ICOLLECT_API_URL}/accounts/${this.selectedMerchant}/${this.selectedPayment}/${accountNumber}?traceId=${uuidv4()}`, {
          headers: this.defaultHeader,
        }).pipe(
          catchError((error) => {
            this.helpers.triggerToast(error?.error?.data?.uiMessage, "Account Lookup", "error")
            this.lookupAccountLoadingStates.set(transactionIndex, false);
  
            return EMPTY
          })
        ).subscribe((data: any) => {
          this.lookupAccountLoadingStates.set(transactionIndex, false);

          const lookupResponse = data.data as AccountLookup

          this.lookupAccountResponses.set(transactionIndex, data?.data || {})

          if (data?.data) {
            // Patch values immediately for LOOKUP payment flows. Not for PETRA flow
            if (this.targetPayment.paymentFlow === "LOOKUP") {
              transaction.patchValue({
                accountName: data.data.accountName || '',
                description: data.data.description || '',
                amountDue: data.data.accountBalance || 0,
                currency: data.data.currency || '',
                initialMinimumPaymentMade: data.data.options?.initialMinimumPaymentMade ?? true
              });
            }

            if (data.data.currency) {
              this.defaultCurrency = data.data.currency;
            }

          } else {
            this.helpers.triggerToast("No account found with the provided account number.", "Account Lookup", "error");
          }

          if (this.targetPayment.paymentFlow === "LOOKUP") {
            if (lookupResponse.invoices?.length > 0) {
              this.targetTransactionLookupInvoiceOptions = lookupResponse.invoices.map((invoice: any) => {
                return {
                  label: `${invoice.invoiceNumber} - ${invoice.currency} ${invoice.amountDue} - ${invoice.description}`,
                  value: invoice.invoiceNumber
                }
              });
              this.targetTransactionLookupInvoice = lookupResponse.invoices[0].invoiceNumber;
              this.transactions.at(transactionIndex)?.get('accountNumber')?.setValue(this.targetTransactionLookupInvoice || '');
              this.onAccountNumberChange(transactionIndex);
              this.helpers.triggerPopup("#select-invoice-popup")
            }
          }

          if (this.targetPayment.paymentFlow === "PETRA") {
            if (lookupResponse.payments?.length > 0) {
              this.targetTransactionLookupPaymentOptions = lookupResponse.payments.map((payment: any) => {
                return {
                  label: payment?.name,
                  value: payment?.id || ""
                }
              })?.filter(item => item?.value !== "");
              this.onAccountNumberChange(transactionIndex);
              this.helpers.triggerPopup("#select-payment-popup")
            }
          }

          
        })
    }
  }

  verifyCheque() {
    // Cheque form validation
    if (!this.selectedBank) {
      this.isBankValid = false;
    } else {
      this.isBankValid = true
    }

    const chequePaymentForm = this.chequePaymentForm
    const chequePaymentFormValue = chequePaymentForm?.value
    chequePaymentForm?.markAllAsTouched()
    chequePaymentForm?.updateValueAndValidity()

    if (!chequePaymentForm?.valid || this.isBankValid === false) {
      this.helpers.triggerToast("Please ensure all required fields are completed before proceeding to verify.", "Warning!", "warning")
      return
    }

    this.isVerifyingCheque = true

    const chequeDetails = {
      "traceId": uuidv4(),
      "data": {
        "bankCode": this.bankNameCodeMap.get(this.selectedBank),
        "accountNumber": chequePaymentFormValue?.chequeAccountNumber || "",
        "chequeNumber": chequePaymentFormValue?.chequeNumber || "",
        "sortCode": chequePaymentFormValue?.chequeSortCode || "",
        "amount": parseFloat(this.totalAmount.toFixed(2))
      }
    }

    let url = `${environment.ICOLLECT_API_URL}/verify-cheque`
    this.chequesService.verifyCheque(url, chequeDetails, {
      headers: this.defaultHeader,
    }).pipe(
      catchError((error) => {
        this.helpers.triggerToast(error?.error?.data?.uiMessage, "Verify Cheque", "error")
        this.isVerifyingCheque = false
        return EMPTY
      })
    ).subscribe((data: any) => {
      this.isVerifyingCheque = false
      console.log("Cheque Data", data)
    })

  }

  commitTransaction() {
    // Validation
    if (!this.selectedPaymentMethod) {
      this.isPaymentMethodValid = false
      return
    } else {
      this.isPaymentMethodValid = true
    }

    if (this.selectedPaymentMethod === this.fundingMethods.fundsTransfer) {
      const bankAccountNumberControls = this.payerForm.get("bankAccountNumber")
      bankAccountNumberControls?.setValidators(Validators.required);
      bankAccountNumberControls?.markAllAsTouched()
      bankAccountNumberControls?.updateValueAndValidity()

      if (!bankAccountNumberControls?.valid) {
        return
      }

      if (!this.isCustomerBankAccountVerified) {
        this.helpers.triggerToast("Please ensure customer bank account is verified before proceeding to commit transaction.", "Warning!", "warning")
        return
      }
    }

    if (this.selectedPaymentMethod === this.fundingMethods.cheque) {
      if (!this.selectedBank) {
        this.isBankValid = false;
      } else {
        this.isBankValid = true
      }

      const chequePaymentForm = this.chequePaymentForm
      chequePaymentForm?.markAllAsTouched()
      chequePaymentForm?.updateValueAndValidity()

      if (!chequePaymentForm?.valid) {
        return
      }

      if (!this.isCustomerChequeVerified) {
        this.helpers.triggerToast("Please ensure cheque details are verified before proceeding to commit transaction.", "Warning!", "warning")
        return
      }
    }

    if (
      this.selectedPaymentMethod === this.fundingMethods.mobileMoney ||
      this.selectedPaymentMethod === this.fundingMethods.airtelTigoMomo ||
      this.selectedPaymentMethod === this.fundingMethods.vodafoneCash
    ) {
      this.paymentForm.markAllAsTouched();
      this.paymentForm.updateValueAndValidity();

      if (!this.paymentForm.valid) {
        return
      }
    }

    // Payload preparation
    const payer = this.payerForm.value
    const payment = this.paymentForm.value
    const chequeDetails = this.chequePaymentForm.value
    let transactions = this.transactions.value || []

    transactions = transactions.map((item: any) => {
      delete item['subsidiaries']
      delete item['subsidiariesFlow']
      item['amountPaid'] = parseFloat(item['amountPaid'])
      return item
    })

    let debitAccountNumber = ""
    if (this.selectedPaymentMethod === this.fundingMethods.fundsTransfer) {
      debitAccountNumber = payer.bankAccountNumber
    } else if (
      this.selectedPaymentMethod === this.fundingMethods.mobileMoney ||
      this.selectedPaymentMethod === this.fundingMethods.airtelTigoMomo ||
      this.selectedPaymentMethod === this.fundingMethods.vodafoneCash
    ) {
      debitAccountNumber = payment?.phoneNumber
    }

    let chequeNumber = "", chequeSortCode = "", chequeAccountNumber = "", chequeBankName = ""
    if (this.selectedPaymentMethod === this.fundingMethods.cheque) {
      chequeNumber = chequeDetails?.chequeNumber
      chequeSortCode = chequeDetails?.chequeSortCode
      chequeAccountNumber = chequeDetails?.chequeAccountNumber
      chequeBankName = this.selectedBank
    }

    const transactionData = {
      "traceId": uuidv4(),
      "data": {
        "merchantNamespace": this.selectedMerchant,
        "paymentId": this.selectedPayment,
        "transactions": transactions,
        "currency": this.defaultCurrency,
        "channel": "BRANCH",
        "segmentCode": payer.segmentCode || '',
        "originatingAccount": "",
        "redirectURL": "",
        "fundingMethod": {
          "keyword": this.selectedPaymentMethod,
          "chequeNumber": chequeNumber,
          "chequeSortCode": chequeSortCode,
          "chequeAccountNumber": chequeAccountNumber,
          "chequeBankName": chequeBankName,
          "debitAccount": debitAccountNumber,
          "authenticationToken": ""
        },
        "payer": {
          "name": payer.name,
          "phoneNumber": payer.phoneNumber,
          "email": payer.email
        },
        "id": {
          "number": payer.idNumber,
          "type": payer.idType
        }
      }
    }

    // Make API call to create transaction
    this.isCreatingTransaction = true
    this.transactionsService
      .createTransactions( `${environment.ICOLLECT_API_URL}/transactions`, transactionData, {
        headers: this.defaultHeader,
      }).pipe(
        catchError((error) => {
          const errorMessages = error?.error?.data?.uiMessages || []
          if (Array.isArray(errorMessages)) {
            errorMessages.forEach(message => {
              this.helpers.triggerToast(message, "Perform Transaction", "error")
            })
          } else {
            this.helpers.triggerToast(error?.error?.data?.uiMessage, "Perform Transaction", "error")
          }
          this.isCreatingTransaction = false

          return EMPTY
        })
      ).subscribe((data: any) => {
        this.isCreatingTransaction = false

        const uiMessages = data?.data?.uiMessages || []
        const receiptNumbers = data?.data?.receiptNumbers || []
        this.transactionReceiptNumbers = receiptNumbers

        uiMessages.forEach((message: string) => {
          const isSuccessMessage = message?.includes("RECORDED")
          this.helpers.triggerToast(message, "Perform Transaction", isSuccessMessage ? "success" : "error", "60000")
        })

        this.helpers.triggerPopup("#transaction-status-popup")

      })
  }

  getTransactionReceipts() {
    const namespace = this.selectedMerchant
    this.transactionReceiptNumbers.forEach((receiptNumber: string) => {
      const urlTree = this.router.createUrlTree(
        ['/receipt', namespace, receiptNumber]
      );
      const url = this.router.serializeUrl(urlTree);
      const fullUrl = window.location.origin + url;
      window.open(fullUrl, '_blank');
    })
    
    // close popup and reset values
    this.helpers.closePopup("#transaction-status-popup")
    this.clearTransactions()
    this.breadcrumbs = []
    this.selectedMerchant = ''
    this.selectedPayment = ''
    this.currentStep = 0
  }

  AmountPaidValidator(
    partPaymentAllowed: boolean,
    minimumInitialPayment: { required: boolean; percentage: number }
  ): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
      const amountPaidCtrl = group.get('amountPaid');
      const amountDueCtrl = group.get('amountDue');
      const currencyCtrl = group.get('currency');
      const initialMinimumPaymentMadeCtrl = group.get('initialMinimumPaymentMade');
      let minimumInitialAmountAllowed = 0.0
  
      if (!amountPaidCtrl || !amountDueCtrl || !currencyCtrl) {
        return null;
      }
  
      const amountPaid = Math.abs(parseFloat(amountPaidCtrl.value) || 0);
      const amountDue = Math.abs(parseFloat(amountDueCtrl.value) || 0);
      const currency = currencyCtrl.value || '';
      const initialMinimumPaymentMade = initialMinimumPaymentMadeCtrl?.value ?? true

      if (initialMinimumPaymentMade === false) {
        minimumInitialAmountAllowed =
          (this.minimumInitialPayment.percentage / 100) *
          parseFloat(
            amountDue.toString()
          );
      }
  
      const errors: Record<string, string> = {};
  
      if (amountPaid <= 0) {
        errors['amountPaidInvalid'] = 'You MUST provide a valid amount to be paid';
      }
  
      if (!partPaymentAllowed && amountDue > 0 && amountPaid !== amountDue) {
        errors['amountPaidMismatch'] = 'You MUST pay exactly the amount due';
      }
  
      if (partPaymentAllowed && amountPaid <= 0) {
        errors['amountTooLow'] = `You MUST pay above ${currency} 0.00`;
      }
  
      if (
        minimumInitialPayment?.required &&
        !initialMinimumPaymentMade &&
        amountPaid < minimumInitialAmountAllowed
      ) {
        errors['minimumNotMet'] = `You must pay at least ${minimumInitialPayment.percentage}% of the amount due i.e. ${currency} ${minimumInitialAmountAllowed}`;
      }

      if (amountDue !== 0 && amountPaid > amountDue) {
        errors['overPayment'] = `You cannot pay more than the amount due: ${currency} ${amountDue}`;
      }

      if (Object.keys(errors).length > 0) {
        amountPaidCtrl.setErrors(errors);
        return errors;
      } else {
        return null
      }

    };
  }

  MultiEmailValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (!value) return null;
  
    const emails = value.split(';').map((e: string) => e.trim());
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  
    const allValid = emails.every((email: string) => emailRegex.test(email));
    return allValid ? null : { multiEmail: true };
  }
  
}
