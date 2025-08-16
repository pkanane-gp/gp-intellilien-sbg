import { Component, CUSTOM_ELEMENTS_SCHEMA, signal, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TabsComponent } from "../../shared/tabs/tabs.component";
import { TabComponent } from '../../shared/tab/tab.component';
import { StepsComponent } from '../../shared/steps/steps.component';
import { StepDirective } from '../../shared/steps/step.directive';
import { SelectComponent } from '../../shared/select/select.component';
import { environment } from '../../../../environment/environment';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { v4 as uuidv4 } from 'uuid';
import { catchError, EMPTY, firstValueFrom, forkJoin, Observable, switchMap, tap, map } from 'rxjs';
import { HelpersService } from '../../../services/shared/helpers.service';
import { MerchantsService } from '../../../services/merchants/merchants.service';
import { PaymentsService } from '../../../services/payments/payments.service';
import { AccountsService } from '../../../services/accounts/accounts.service';
import { UploadsService } from '../../../services/uploads/uploads.service';
import { AbstractControl, FormArray, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { SystemSettings } from '../../../types/general';
import { GlobalsService } from '../../../services/shared/globals.service';



type ConditionalField =
  | 'paymentAccountNumber'
  | 'minimumPercentage'
  | 'amountLimit'
  | 'serviceUrl'
  | 'offlineTransactionIdentifier';

@Component({
  selector: 'app-merchants-management',
  imports: [CommonModule, TabsComponent, TabComponent, StepsComponent, StepDirective, ReactiveFormsModule, FormsModule, SelectComponent],
  templateUrl: './merchants-management.component.html',
  styleUrl: './merchants-management.component.css',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class MerchantsManagementComponent {
  attachment: any[] = [];
  merchantData: any;
  paymentData: any;
  labelData: any;
  accountName: any;
  verifiedAccountNumber:  any;
  paymentAccountName: any;
  originalUpdatePaymentForm: any;
  originalUpdateMerchantForm: any;
  originalUpdateStandardLabelsForm: any;
  originalUpdateLookupLabelsForm: any;
  originalUpdateNonLookupLabelsForm: any;
  primaryContactCode: string = '233'
  secondaryContactCode: string = '233'
  technicalContactCode: string = '233'
  primaryPhoneNumber: string = ''
  secondaryPhoneNumber: string = ''
  technicalPhoneNumber: string = ''
  narrationField1: string = ''
  narrationField2: string = ''
  narrationField3: string = ''
  narrationField4: string = ''
  separator: string = ''
  paymentIdToDeactivate: string = ''
  selectedFile1: File | null = null;
  selectedFile2: File | null = null;
  imagePreviewUrl1: string | null = null;
  imagePreviewUrl2: string | null = null;
  isAccountValid = false;
  isPaymentAccountValid = false;
  isUpdatedAccountValid = true;
  isUpdatedPaymentAccountValid = false;
  accountNameFound = false;
  displayingOtherContact = false;
  isPaymentAccountSeparate = false;
  // updateIsPaymentAccountSeparate = false;
  requireMinimumAmount = false;
  // updateRequireMinimumAmount = false;
  enableAmountLimit = false;
  // updateEnableAmountLimit = false;
  allowExternalAccountLookup = false;
  // updateAllowExternalAccountLookup = false;
  allowOfflineProcessing = false;
  // updateAllowOfflineProcessing = false;
  enableMerchantReceipt = false;
  updateenableMerchantReceipt = false;
  fetchingAccountName = false;
  allowPartPayment = false;
  updateAllowPartPayment = false;
  allowAccountLookup = false;
  updateAllowAccountLookup = false;
  accountVerificationError = false;
  paymentAccountVerificationError = false;
  updatingMerchant = false;
  updatingPayment = false;
  updatingLabels = false;
  paymentCount = 1


  
  // createMerchantForm: FormGroup;
  setupMerchant: FormGroup;
  contactForm: FormGroup;
  otherContactForm: FormGroup;
  // addPayment: FormGroup;
  // addPayment: FormArray;
  paymentForms!: FormGroup;
  updateMerchantForm: FormGroup;
  updatePaymentForm: FormGroup;
  updateStandardLabelsForm: FormGroup;
  updateLookupLabelsForm: FormGroup;
  updateNonLookupLabelsForm: FormGroup

  // Phone numbers
  phoneCodeDropdownOptions: any
  knownCountryCodes: any

  dropdownAttributes = { 
    'height': '48px',
    'class': 'select-small bg-transparent',
    'searchable': 'true', 
    'dropdown-width': 'max(100%, max-content)' 
  }

  phoneCodeDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': '',
    'searchable': 'true',
    'class': 'select-small bg-muted bordered-grey',
    'dropdown-width': '350px'
  }

  narrationFieldDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': '',
    'searchable': 'false',
  }

  merchantsDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': 'Select Merchant',
    'searchable': 'true',
  }

  paymentFlowDropdownAttributes = {
    ...this.dropdownAttributes,
    'placeholder': 'Select Payment Flow',
    'searchable': 'false',
  }

  allNarrationFields: any = []

  settings!: SystemSettings
  allMerchants: any = []
  selectedMerchant: string = ''
  isSelectedMerchantValid: boolean = true
  isAddingPayment: boolean = false

  allPaymentFlows: any = [
    {
      label: "Lookup",
      value: "LOOKUP"
    },
    {
      label: "Subsidiaries",
      value: "SUBSIDIARIES"
    },
    {
      label: "Petra",
      value: "PETRA"
    }
  ]
  selectedPaymentFlow: string = ''
  isSelectedPaymentFlowValid: boolean = true

  constructor(
    private fb: FormBuilder,
    private merchantsService: MerchantsService,
    private paymentsService: PaymentsService,
    private accountsService: AccountsService,
    private uploadsService: UploadsService,
    private globalsService: GlobalsService,
    private helpers: HelpersService,
  ) {

    this.setupMerchant = this.fb.group({
      merchantName: ['', Validators.required],
      accountNumber: ['', Validators.required],//TO DO: validate length
    })

    this.contactForm = this.fb.group({
      contactName: ['', Validators.required],
      contactEmail: ['', [Validators.required, Validators.email]],
      phoneNumber: ['', Validators.required], //TO DO: validate phone number
    })

    this.otherContactForm = this.fb.group({
      secondaryContactName: ['', Validators.required],
      secondaryContactEmail: ['', [Validators.required, Validators.email]],
      secondaryPhoneNumber: ['', Validators.required], //TO DO: validate phone number
      technicalContactName: ['', Validators.required],
      technicalContactEmail: ['', [Validators.required, Validators.email]],
      technicalPhoneNumber: ['', Validators.required], //TO DO: validate phone number
    })

    
    
    // this.addPayment = this.fb.array([]);

    // this.addPayment = this.fb.group({
    //   paymentName: ['', Validators.required],
    //   paymentDescription: ['', Validators.required],
    //   paymentAccountNumber: ['', [this.conditionalValidator('paymentAccountNumber', 'addPayment')]],//TO DO: validate length
    //   minimumPercentage: ['', [this.conditionalValidator('minimumPercentage', 'addPayment')]],
    //   amountLimit: ['', [this.conditionalValidator('amountLimit', 'addPayment')]],
    //   serviceUrl: ['', [this.conditionalValidator('serviceUrl', 'addPayment')]],
    //   offlineTransactionIdentifier: ['', [this.conditionalValidator('offlineTransactionIdentifier', 'addPayment')]],
    // })

    this.updateMerchantForm = this.fb.group({
      merchantName: ['', Validators.required],
      merchantNamespace: ['', null],
      accountNumber: ['', Validators.required],
      primaryContactName: ['', Validators.required],
      primaryPhoneNumber: ['', Validators.required],
      primaryEmail: ['', [Validators.required, Validators.email]],
      secondaryContactName: ['', Validators.required],
      secondaryPhoneNumber: ['', Validators.required],
      secondaryEmail: ['', [Validators.required, Validators.email]],
      technicalContactName: ['', Validators.required],
      technicalPhoneNumber: ['', Validators.required],
      technicalEmail: ['', [Validators.required, Validators.email]]

    })

    this.updatePaymentForm = this.fb.group({
      paymentName: ['', Validators.required],
      paymentDescription: ['', Validators.required],
      updateIsPaymentAccountSeparate: [false],
      paymentAccountNumber: ['', Validators.required],
      updateAllowPartPayment: [false],
      updateRequireMinimumAmount: [{ value: false, disabled: true }],
      minimumPercentage: ['', [this.conditionalValidator('minimumPercentage', 'updatePaymentForm')]],  //TO DO:
      updateEnableAmountLimit: [false],
      amountLimit: ['', [this.conditionalValidator('amountLimit', 'updatePaymentForm')]],
      updateAllowAccountLookup: [false],
      updateAllowExternalAccountLookup: [{ value: false, disabled: true }],
      serviceUrl: ['', [this.conditionalValidator('serviceUrl', 'updatePaymentForm')]],
      updateAllowOfflineProcessing: [false],
      offlineTransactionIdentifier: ['', [this.conditionalValidator('offlineTransactionIdentifier', 'updatePaymentForm')]],
      updateEnableMerchantReceipt: [false],
      updateEnableReceiptWhenIncomplete: [false],
      merchantNamespace: ['', null],
      id: ['', null],
      merchantName: ['']
    })

    this.updateStandardLabelsForm = this.fb.group({
      merchantName: ['', null],
      merchantNamespace: ['', null],
      addTransactionId: [false],
      appendPaymentMethod: [false],
      field1: ['', Validators.required],
      field2: ['', Validators.required],
      field3: ['', Validators.required],
      field4: ['', Validators.required],
      field1Length: ['', Validators.required],
      field2Length: ['', Validators.required],
      field3Length: ['', Validators.required],
      field4Length: ['', Validators.required],
      accountNumberAlias: ['', Validators.required],
      showAccountNumberAlias: [false],
      accountNameAlias: ['', Validators.required],
      showAccountNameAlias: [false],
      amountDueAlias: ['', Validators.required],
      showAmountDueAlias: [false],
      amountPaidAlias: ['', Validators.required],
      currencyAlias: ['', Validators.required],
      payerNameAlias: ['', Validators.required],
      payerPhoneAlias: ['', Validators.required],
      payerEmailAlias: ['', Validators.required],
      idTypeAlias: ['', Validators.required],
      idNumberAlias: ['', Validators.required],
      separator: ['']
    })

    this.updateLookupLabelsForm = this.fb.group({
      optionalField1: ['', Validators.required],
      showToTeller1: [false],
      showInReports1: [false],

      optionalField2: ['', Validators.required],
      showToTeller2: [false],
      showInReports2: [false],

      optionalField3: ['', Validators.required],
      showToTeller3: [false],
      showInReports3: [false],

      optionalField4: ['', Validators.required],
      showToTeller4: [false],
      showInReports4: [false],

      optionalField5: ['', Validators.required],
      showToTeller5: [false],
      showInReports5: [false],

      optionalField6: ['', Validators.required],
      showToTeller6: [false],
      showInReports6: [false],

      optionalField7: ['', Validators.required],
      showToTeller7: [false],
      showInReports7: [false],

      optionalField8: ['', Validators.required],
      showToTeller8: [false],
      showInReports8: [false],

      optionalField9: ['', null],
      showToTeller9: [false],
      showInReports9: [false],

      optionalField10: ['', null],
      showToTeller10: [false],
      showInReports10: [false],
    })

    this.updateNonLookupLabelsForm = this.fb.group({
      optionalField1: ['', Validators.required],
      showToTeller1: [false],
      showInReports1: [false],

      optionalField2: ['', Validators.required],
      showToTeller2: [false],
      showInReports2: [false],

      optionalField3: ['', Validators.required],
      showToTeller3: [false],
      showInReports3: [false],

      optionalField4: ['', Validators.required],
      showToTeller4: [false],
      showInReports4: [false],

      optionalField5: ['', Validators.required],
      showToTeller5: [false],
      showInReports5: [false],

      optionalField6: ['', Validators.required],
      showToTeller6: [false],
      showInReports6: [false],

      optionalField7: ['', Validators.required],
      showToTeller7: [false],
      showInReports7: [false],

      optionalField8: ['', Validators.required],
      showToTeller8: [false],
      showInReports8: [false],

      optionalField9: ['', null],
      showToTeller9: [false],
      showInReports9: [false],

      optionalField10: ['', null],
      showToTeller10: [false],
      showInReports10: [false],
    })

    this.phoneCodeDropdownOptions = this.helpers.getPhoneCodes()
    this.knownCountryCodes = this.helpers.getPhoneCodes().map(item => item?.value)

    this.settings = this.globalsService.getSettings()
    this.primaryContactCode = this.settings.defaultCountryCode
    this.secondaryContactCode = this.settings.defaultCountryCode
    this.technicalContactCode = this.settings.defaultCountryCode
  }

  get addPaymentFormArray(): FormArray {
    return this.paymentForms.get('addPaymentForm') as FormArray;
  }

  createPaymentForm(): FormGroup {
    return this.fb.group({
      paymentName: ['', Validators.required],
      paymentDescription: ['', Validators.required],
      paymentAccountNumber: ['', [this.conditionalValidator('paymentAccountNumber', 'addPayment')]],//TO DO: validate length
      minimumPercentage: ['', [this.conditionalValidator('minimumPercentage', 'addPayment')]],
      amountLimit: ['', [this.conditionalValidator('amountLimit', 'addPayment')]],
      serviceUrl: ['', [this.conditionalValidator('serviceUrl', 'addPayment')]],
      offlineTransactionIdentifier: ['', [this.conditionalValidator('offlineTransactionIdentifier', 'addPayment')]],
    });
  }

  activePaymentFormIndex: number = 0;
  formOpenStates: boolean[] = [];
  canAddNewPayment= false;

toggleForm(index: number) {
  this.formOpenStates[index] = !this.formOpenStates[index];
}

addNewPaymentForm(): void {
  console.log('Add payment clicked');
  this.addPaymentFormArray.push(this.createPaymentForm());
  this.activePaymentFormIndex = this.addPaymentFormArray.length - 1;
  this.canAddNewPayment = true;
  this.formOpenStates.push(true);
  this.formOpenStates = this.addPaymentFormArray.controls.map((_, index) => index === this.addPaymentFormArray.length - 1);
//   this.formOpenStates = this.formOpenStates.map(() => false); // Close all
// this.formOpenStates.push(true); // Open only the new one

}

removePaymentForm(index: number): void {
  this.addPaymentFormArray.removeAt(index);
}

  

  currentStep: number = 0
  stepCount: number = 2

  prevStep() {
    if (this.currentStep > 0) {
      this.currentStep--;
    }
  }

  nextStep() {
    if (this.currentStep < this.stepCount) {
      if (this.currentStep === 0 && (this.setupMerchant.invalid || !this.isAccountValid)) {
        this.setupMerchant.markAllAsTouched();
        this.accountVerificationError = true;
        return;
      }
      
      if (this.currentStep === 1) {
        if (!this.displayingOtherContact) {
          // When other contact is NOT displayed, only check contactForm
          if (this.contactForm.invalid) {
            this.contactForm.markAllAsTouched();
            console.log("Contact form invalid");
            return;
          }
        } else {
          // When other contact IS displayed, check both forms
          if (this.contactForm.invalid || this.otherContactForm.invalid) {
            this.contactForm.markAllAsTouched();
            this.otherContactForm.markAllAsTouched();
            console.log("One or both forms invalid");
            return;
          }
        }
      }
      
  
      this.currentStep++;
    } else {
      if (this.currentStep === 2) {
        const currentForm = this.addPaymentFormArray.at(this.activePaymentFormIndex);
        if (currentForm.invalid) {
          currentForm.markAllAsTouched();
          return;
        }
      
        if (this.isPaymentAccountSeparate && !this.isPaymentAccountValid) {
          console.log("cant seeee", this.isPaymentAccountSeparate, this.isPaymentAccountValid)
          this.paymentAccountVerificationError = true;
          return;
        }
        this.createMerchant()
        // this.createPayment()
      }
    }
  }
  

  private validationRules = {
    paymentAccountNumber: {
      condition: () => this.isPaymentAccountSeparate,
      validators: [Validators.required]
    },
    minimumPercentage: {
      condition: () => this.requireMinimumAmount,
      validators: [Validators.required, Validators.min(1), Validators.max(99)]
    },
    amountLimit: {
      condition: () => this.enableAmountLimit,
      validators: [Validators.required, Validators.min(1)]
    },
    serviceUrl: {
      condition: () => this.allowExternalAccountLookup,
      validators: [Validators.required, Validators.pattern(/^(https?:\/\/)[\w\-]+(\.[\w\-]+)+[/#?]?.*$/)]
    },
    offlineTransactionIdentifier: {
      condition: () => this.allowOfflineProcessing,
      validators: [Validators.required, Validators.pattern(/^[A-Za-z]{5}$/)]
    }
  };

  private updateFormValidationRules = {
    paymentAccountNumber: {
      condition: () => this.updatePaymentForm.get('updateIsPaymentAccountSeparate')?.value,
      validators: [Validators.required]
    },
    minimumPercentage: {
      condition: () => this.updatePaymentForm?.get('updateRequireMinimumAmount')?.value,
      validators: [Validators.required, Validators.min(1), Validators.max(99)]
    },
    amountLimit: {
      condition: () => this.updatePaymentForm?.get('updateEnableAmountLimit')?.value,
      validators: [Validators.required, Validators.min(1)]
    },
    serviceUrl: {
      condition: () => this.updatePaymentForm?.get('updateAllowExternalAccountLookup')?.value,
      validators: [Validators.required, Validators.pattern(/^(https?:\/\/)[\w\-]+(\.[\w\-]+)+[/#?]?.*$/)]
    },
    offlineTransactionIdentifier: {
      condition: () => this.updatePaymentForm?.get('updateAllowOfflineProcessing')?.value,
      validators: [Validators.required, Validators.pattern(/^[A-Za-z]{5}$/)]
    }
  };

  private conditionalValidator(fieldName: ConditionalField, formType: string) {
    if (formType === 'addPayment') {
      return (control: AbstractControl) => {
        const rule = this.validationRules[fieldName];
        if (!rule || !rule.condition()) {
          return null; // No validation needed
        }
        
        // Apply all validators for this field
        for (const validator of rule.validators) {
          const result = validator(control);
          if (result !== null) {
            return result; // Return first validation error
          }
        }
        
        return null; // All validations passed
      };
    }
    if (formType === 'updatePaymentForm') {
      return (control: AbstractControl) => {
        const rule = this.updateFormValidationRules[fieldName];
        if (!rule || !rule.condition()) {
          return null; // No validation needed
        }
        
        // Apply all validators for this field
        for (const validator of rule.validators) {
          const result = validator(control);
          if (result !== null) {
            return result; // Return first validation error
          }
        }
        
        return null; // All validations passed
      };
    }

    return (_: AbstractControl) => null;
  }

  preventInvalidInput(event: KeyboardEvent) {
    const key = event.key;
    if (!/^[1-9]$/.test(key)) {
      event.preventDefault();
    }
  }
  
  preventPaste(event: ClipboardEvent) {
    const clipboardData = event.clipboardData?.getData('text');
    if (!clipboardData?.match(/^\d+$/)) {
      event.preventDefault();
    }
  }
  

  onCheckboxChange() {
    this.addPaymentFormArray.controls.forEach(group => {
      Object.keys(this.validationRules).forEach(fieldName => {
        group.get(fieldName)?.updateValueAndValidity();
      });
    });
  }

  updateConditionalValidators(requestType: string) {
    if (requestType === 'addPayment') {
      this.addPaymentFormArray.controls.forEach(group => {
        Object.keys(this.validationRules).forEach(fieldName => {
          group.get(fieldName)?.updateValueAndValidity();
        });
      });
    }
    if (requestType === 'updatePaymentForm') {
      Object.keys(this.validationRules).forEach(fieldName => {
        this.updatePaymentForm.get(fieldName)?.updateValueAndValidity();
      });
    }
    if (requestType === 'updateLabels') {
      Object.keys(this.validationRules).forEach(fieldName => {
        this.updateStandardLabelsForm.get(fieldName)?.updateValueAndValidity();
        this.updateLookupLabelsForm.get(fieldName)?.updateValueAndValidity();
        this.updateNonLookupLabelsForm.get(fieldName)?.updateValueAndValidity();
      });
    }
  }

  onAllowPartPaymentsChange() {
    if (!this.allowPartPayment) {
      // If Allow Part Payments is unchecked, uncheck the second box
      this.requireMinimumAmount = false;
      // this.addPayment.get('minimumPercentage')?.reset();     TO DO: restore
    }
  
    // Update validators that depend on these checkboxes
    this.updateConditionalValidators('addPayment');
  }

  onUpdateAllowPartPaymentsChange() {
    this.updatePaymentForm.get('updateAllowPartPayment')?.valueChanges.subscribe(value => {
      const requireMinCtrl = this.updatePaymentForm.get('updateRequireMinimumAmount');
    
      if (value) {
        requireMinCtrl?.enable();
      } else {
        requireMinCtrl?.disable();
        requireMinCtrl?.setValue(false); 
        this.updatePaymentForm.get('minimumPercentage')?.reset();
      }
    });
    
      this.updateConditionalValidators('updatePaymentForm');
  }

  onAllowAccountLookupChange() {
    if (!this.allowAccountLookup) {
      this.allowExternalAccountLookup = false;
      // this.addPayment.get('serviceUrl')?.reset();      TO DO: restore
    }
  
    this.updateConditionalValidators('addPayment');
  }

  onUpdateAllowAccountLookupChange() {
    this.updatePaymentForm.get('updateAllowAccountLookup')?.valueChanges.subscribe(value => {
      const requireMinCtrl = this.updatePaymentForm.get('updateAllowExternalAccountLookup');
    
      if (value) {
        requireMinCtrl?.enable();
      } else {
        requireMinCtrl?.disable();
        requireMinCtrl?.setValue(false); 
        this.updatePaymentForm.get('serviceUrl')?.reset();
      }
    });
  
    this.updateConditionalValidators('updatePaymentForm');
  }

  @ViewChild('cancelButton1') cancelButton1!: ElementRef<HTMLButtonElement>;
  @ViewChild('cancelButton2') cancelButton2!: ElementRef<HTMLButtonElement>;
  @ViewChild('cancelButton3') cancelButton3!: ElementRef<HTMLButtonElement>;
  @ViewChild('fileInput1') fileInput1!: ElementRef<HTMLInputElement>;
  @ViewChild('fileInput2') fileInput2!: ElementRef<HTMLInputElement>;
  selectedFileName1: string = '';
  selectedFileName2: string = '';

  triggerFileInput1() {
    this.fileInput1.nativeElement.click();
  }
  
  triggerFileInput2() {
    this.fileInput2.nativeElement.click();
  }
  

  readFileAsBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
  
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1]; 
        resolve(base64String);
      };
  
      reader.onerror = error => reject(error);
    });
  }

  async onFileSelected(event: Event, type: string) {
    console.log("type: ", type)
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0]; 
      const reader = new FileReader();
      if (type === 'image-preview-url1') {
        this.selectedFile1 = file;
        this.selectedFileName1 = file.name;
        reader.onload = () => {
          this.imagePreviewUrl1 = reader.result as string;
        };
      }
  
      if (type === 'image-preview-url2') {
        this.selectedFile2 = file;
        this.selectedFileName2 = file.name;
        reader.onload = () => {
          this.imagePreviewUrl2 = reader.result as string;
        };
      }
    reader.readAsDataURL(file);

    // Reset the file input if needed
    input.value = '';
      
    } else {
      this.imagePreviewUrl1 = null;
      this.imagePreviewUrl2 = null;
    }
}

ngOnInit(): void {
  this.getManageMerchantsTableEl = document.querySelectorAll(".merchants-table")[0]
  this.getManageMerchantsTableEl?.setAttribute("options", JSON.stringify(this.baseManageMerchantsTableEl))
  this.getManageMerchantsTableEl?.setAttribute("loading", "true")

  this.getManagePaymentsTableEl = document.querySelectorAll(".payments-table")[0]
  this.getManagePaymentsTableEl?.setAttribute("options", JSON.stringify(this.baseManagePaymentsTableEl))
  this.getManagePaymentsTableEl?.setAttribute("loading", "true")

  this.getManageLabelsTableEl = document.querySelectorAll(".labels-table")[0]
  this.getManageLabelsTableEl?.setAttribute("options", JSON.stringify(this.baseManageLabelsTableEl))
  this.getManageLabelsTableEl?.setAttribute("loading", "true")


  this.fetchMerchants()
  this.fetchPayments()
  this.fecthMerchantNarrationFields()
  this.listenForAccountChanges()
  this.onUpdateAllowPartPaymentsChange()
  this.onUpdateAllowAccountLookupChange()

  this.paymentForms = this.fb.group({
    addPaymentForm: this.fb.array([
      this.createPaymentForm()
    ]) 
  });

  this.formOpenStates = [true];
}


baseManageMerchantsTableEl: any = {
  type: "stripped",
  columns: [
    { field: "merchant", header: "Merchant", type: "raw", data: `<div class="{$ROW['active'] ? '' : 'text-grey-light-active'}">{$ROW['merchant']}</div>` },
    { field: "namespace", header: "Namespace", type: "raw", data: `<div class="{$ROW['active'] ? '' : 'text-grey-light-active'}">{$ROW['namespace']}</div>` }, //
    {
      field: "", header: "Action", type: "raw", data: `
      <div class="action">
        <a href="javascript:void(0);" class="dropdown-parent pointer p-link">
            <span class="u-icon">dots-v</span>
        </a>
        <div class="dropdown-child">
            <ul>
                <li class="pointer" data-event="xTableCustomViewMerchant" data-drawer-trigger="#merchant-drawer"><a>View</a></li>
                <li class="pointer" data-event="xTableCustomUpdateMerchant"><a>Edit</a></li>
            </ul>
        </div>
      </div>
      ` },
  ],
  rows: [],
  pagination: {
    paginationType: "client",
    numberPerPage: 10,
    position: "left",
    totalDataSize: 200,
    numberPerPageOptions: [10, 20, 50]
  }
}

baseManagePaymentsTableEl: any = {
  type: "stripped",
  columns: [
    { field: "paymentName", header: "Payment Name", type: "raw", data: `<div class="{$ROW['active'] ? '' : 'text-grey-light-active'}">{$ROW['paymentName']}</div>` },
    { field: "description", header: "Description", type: "raw", data: `<div class="{$ROW['active'] ? '' : 'text-grey-light-active'}">{$ROW['description']}</div>` },
    { field: "merchant", header: "Merchant", type: "raw", data: `<div class="{$ROW['active'] ? '' : 'text-grey-light-active'}">{$ROW['merchant']}</div>` },
    {
      field: "", header: "Action", type: "raw", data: `
      <div class="action">
        <a href="javascript:void(0);" class="dropdown-parent pointer p-link">
            <span class="u-icon">dots-v</span>
        </a>
        <div class="dropdown-child">
            <ul>
                <li class="pointer" data-event="xTableCustomViewPayment"><a>View</a></li>
                <li class="pointer" data-event="xTableCustomUpdatePayment"><a>Edit</a></li>
                <li class="pointer {$ROW['active'] ? '' : 'd-none'}" data-event="xTableCustomDeactivatePayment"><a>Deactivate</a></li>
                <li class="pointer {$ROW['active'] ? 'd-none' : ''}" data-event="xTableCustomReactivatePayment"><a>Reactivate</a></li>
            </ul>
        </div>
      </div>
      ` },
  ],
  rows: [],
  pagination: {
    paginationType: "client",
    numberPerPage: 10,
    position: "left",
    totalDataSize: 200,
    numberPerPageOptions: [10, 20, 50]
  }
}

baseManageLabelsTableEl: any = {
  type: "stripped",
  columns: [
    { field: "merchantName", header: "Merchants", sortable: false },
    { field: "narrationFormat", header: "Narration Format", sortable: false },
    {
      field: "", header: "Action", type: "raw", data: `
      <div class="action">
        <a href="javascript:void(0);" class="dropdown-parent pointer p-link">
            <span class="u-icon u-icon-16" style="color: #1063F1" data-event="xTableCustomUpdateLabel">o-pencil-edit</span>
        </a>
      </div>
      ` },
  ],
  rows: [],
  pagination: {
    paginationType: "client",
    numberPerPage: 10,
    position: "left",
    totalDataSize: 200,
    numberPerPageOptions: [10, 20, 50]
  }
}

getManageMerchantsTableEl: Element | null = null;
getManagePaymentsTableEl: Element | null = null;
getManageLabelsTableEl: Element | null = null

defaultHeader = {}

fetchMerchants() {
 
  this.merchantsService
      .getMerchants( `${environment.ICOLLECT_API_URL}/merchants?traceId=${uuidv4()}`, {
        headers: this.defaultHeader,
      }).pipe(
        catchError((error) => {
          this.helpers.triggerToast(error?.error?.data?.uiMessage, "Merchants", "error")
          // this.isFetchingMerchant = false

          return EMPTY
        })
      ).subscribe((data: any) => {
        const merchantsTableData = data?.data?.map((item: any) => {
          return {
            merchant: item?.name,
            namespace: item?.namespace,
            logoUrl: item?.logoUrl,
            accountNumber: item?.bankAccountNumber,
            primaryContact: {
              contactName: item?.contact.primary.name,
              email: item?.contact.primary.email,
              phone: item?.contact.primary.phone,
            },
            secondaryContact: {
              contactName: item?.contact.support.name,
              email: item?.contact.support.email,
              phone: item?.contact.support.phone,
            },
            technicalContact: {
              contactName: item?.contact.technical.name,
              email: item?.contact.technical.email,
              phone: item?.contact.technical.phone,
            },
            active: item?.active
          }})

          this.getManageMerchantsTableEl = document.querySelectorAll(".merchants-table")[0];
          this.getManageMerchantsTableEl?.setAttribute("options", JSON.stringify({ ...this.baseManageMerchantsTableEl, rows: merchantsTableData}));

          this.getManageMerchantsTableEl?.setAttribute("loading", "false")

          const search = document.getElementById("merchants-search") as HTMLInputElement;
          const table = document.querySelector(".merchants-table") as HTMLElement;

          search.addEventListener("input", () => {
            table.setAttribute("search-options", JSON.stringify({
              searchKey: search.value,
              fields: [],
            }))
        })

        this.allMerchants = merchantsTableData?.map((item: any) => {
          return {
            label: item?.merchant || "",
            value: item?.namespace || ""
          }
        })

        })
}

fetchPayments() {

  this.paymentsService.getPayments(`${environment.ICOLLECT_API_URL}/payments?traceId=${uuidv4()}`, {
    headers: this.defaultHeader,
  }).pipe(
    catchError((error) => {
      this.helpers.triggerToast(error?.error?.data?.uiMessage, "Payments", "error")

      return EMPTY
    })).subscribe((data: any) => {
      const paymentsTableData = data?.data?.map((item: any) => {
        return {
          id: item?.id,
          paymentName: item?.name,
          description: item?.description,
          merchant: item?.merchantName,
          paymentAccount: item?.bankAccount,
          partPaymentAllowed: item?.partPaymentAllowed,
          initialMinimumPercentage: item?.initialMinimumPercentage,
          enableAmountLimit: item?.enableAmountLimit,
          amountLimit: item?.amountLimit,
          enableLookup: item?.enableLookup,
          serviceUrl: item?.serviceUrl,
          offlineIdentifier: item?.offlineIdentifier,
          enableMerchantReceipt: item?.enableMerchantReceipt,
          merchantNamespace: item?.merchantNamespace,
          paymentFlow: item?.paymentFlow,
          enableReceiptWhenIncomplete: item?.enableReceiptWhenIncomplete,
          active: item?.active
        }})
        
        // this.isPaymentAccountSeparate = !!paymentsTableData?.paymentAccount?.trim();

        // console.log("paymentsTableData", paymentsTableData)

        this.getManagePaymentsTableEl = document.querySelectorAll(".payments-table")[0];
        this.getManagePaymentsTableEl?.setAttribute("options", JSON.stringify({ ...this.baseManagePaymentsTableEl, rows: paymentsTableData}));

        this.getManagePaymentsTableEl?.setAttribute("loading", "false")

        const search = document.getElementById("payments-search") as HTMLInputElement;
        const table = document.querySelector(".payments-table") as HTMLElement;

        search.addEventListener("input", () => {
          table.setAttribute("search-options", JSON.stringify({
            searchKey: search.value,
            fields: [],
          }))
      })
      })
}

fetchLabels() {
  this.merchantsService.getMerchantLabels(`${environment.ICOLLECT_API_URL}/merchant-labels?traceId=${uuidv4()}`, {
    headers: this.defaultHeader,
  }).pipe(
    catchError((error) => {
      this.helpers.triggerToast(error?.error?.data?.uiMessage, "Labels", "error")

      return EMPTY
    })).subscribe((data: any) => {
        const LabelsTableData = data?.data?.map((item: any) => {
          this.narrationField1 = this.getNarrationFieldByValue(item?.narration.field1);
          this.narrationField2 = this.getNarrationFieldByValue(item?.narration.field2);
          this.narrationField3 = this.getNarrationFieldByValue(item?.narration.field3);
          this.narrationField4 = this.getNarrationFieldByValue(item?.narration.field4);
          this.separator = item?.narration?.separator;

          const narrationFormatArr = [this.narrationField1, this.narrationField2, this.narrationField3, this.narrationField4]

          return {
            merchantName: item?.merchantName,
            merchantNamespace: item?.merchantNamespace,
            narrationFormat: narrationFormatArr.filter(Boolean).join(this.separator),
            addRemarks: item?.narration.addRemarks,
            appendPaymentMethod: item?.narration.appendPaymentMethod,
            field1: item?.narration.field1,
            field2: item?.narration.field2,
            field3: item?.narration.field3,
            field4: item?.narration.field4,
            field1Length: item?.narration.field1Length,
            field2Length: item?.narration.field2Length,
            field3Length: item?.narration.field3Length,
            field4Length: item?.narration.field4Length,
            accountNumberAlias: item?.accountNumber.alias,
            showAccountNumberAlias: item?.accountNumber.showToTeller,
            accountNameAlias: item?.accountName.alias,
            showAccountNameAlias: item?.accountName.showToTeller,
            amountDueAlias: item?.amountDue.alias,
            showAmountDueAlias: item?.amountDue.showToTeller,
            amountPaidAlias: item?.amountPaid.alias,
            currencyAlias: item?.currency.alias,
            payerNameAlias: item?.payerName.alias,
            payerPhoneAlias: item?.payerPhoneNumber.alias,
            payerEmailAlias: item?.payerEmail.alias,
            idTypeAlias: item?.idType.alias,
            idNumberAlias: item?.idNumber.alias,
            lookup: {
              optionalField1: item?.options.lookup.optionalField1.alias,
              showToTeller1: item?.options.lookup.optionalField1.showToTeller,
              showInReports1: item?.options.lookup.optionalField1.showInReports,

              optionalField2: item?.options.lookup.optionalField2.alias,
              showToTeller2: item?.options.lookup.optionalField2.showToTeller,
              showInReports2: item?.options.lookup.optionalField2.showInReports,

              optionalField3: item?.options.lookup.optionalField3.alias,
              showToTeller3: item?.options.lookup.optionalField3.showToTeller,
              showInReports3: item?.options.lookup.optionalField3.showInReports,

              optionalField4: item?.options.lookup.optionalField4.alias,
              showToTeller4: item?.options.lookup.optionalField4.showToTeller,
              showInReports4: item?.options.lookup.optionalField4.showInReports,

              optionalField5: item?.options.lookup.optionalField5.alias,
              showToTeller5: item?.options.lookup.optionalField5.showToTeller,
              showInReports5: item?.options.lookup.optionalField5.showInReports,

              optionalField6: item?.options.lookup.optionalField6.alias,
              showToTeller6: item?.options.lookup.optionalField6.showToTeller,
              showInReports6: item?.options.lookup.optionalField6.showInReports,

              optionalField7: item?.options.lookup.optionalField7.alias,
              showToTeller7: item?.options.lookup.optionalField7.showToTeller,
              showInReports7: item?.options.lookup.optionalField7.showInReports,

              optionalField8: item?.options.lookup.optionalField8.alias,
              showToTeller8: item?.options.lookup.optionalField8.showToTeller,
              showInReports8: item?.options.lookup.optionalField8.showInReports,

              optionalField9: item?.options.lookup.optionalField9.alias,
              showToTeller9: item?.options.lookup.optionalField9.showToTeller,
              showInReports9: item?.options.lookup.optionalField9.showInReports,

              optionalField10: item?.options.lookup.optionalField10.alias,
              showToTeller10: item?.options.lookup.optionalField10.showToTeller,
              showInReports10: item?.options.lookup.optionalField10.showInReports,
            },
            nonLookup: {
              optionalField1: item?.options.nonLookup.optionalField1.alias,
              showToTeller1: item?.options.nonLookup.optionalField1.showToTeller,
              showInReports1: item?.options.nonLookup.optionalField1.showInReports,

              optionalField2: item?.options.nonLookup.optionalField2.alias,
              showToTeller2: item?.options.nonLookup.optionalField2.showToTeller,
              showInReports2: item?.options.nonLookup.optionalField2.showInReports,

              optionalField3: item?.options.nonLookup.optionalField3.alias,
              showToTeller3: item?.options.nonLookup.optionalField3.showToTeller,
              showInReports3: item?.options.nonLookup.optionalField3.showInReports,

              optionalField4: item?.options.nonLookup.optionalField4.alias,
              showToTeller4: item?.options.nonLookup.optionalField4.showToTeller,
              showInReports4: item?.options.nonLookup.optionalField4.showInReports,

              optionalField5: item?.options.nonLookup.optionalField5.alias,
              showToTeller5: item?.options.nonLookup.optionalField5.showToTeller,
              showInReports5: item?.options.nonLookup.optionalField5.showInReports,

              optionalField6: item?.options.nonLookup.optionalField6.alias,
              showToTeller6: item?.options.nonLookup.optionalField6.showToTeller,
              showInReports6: item?.options.nonLookup.optionalField6.showInReports,

              optionalField7: item?.options.nonLookup.optionalField7.alias,
              showToTeller7: item?.options.nonLookup.optionalField7.showToTeller,
              showInReports7: item?.options.nonLookup.optionalField7.showInReports,

              optionalField8: item?.options.nonLookup.optionalField8.alias,
              showToTeller8: item?.options.nonLookup.optionalField8.showToTeller,
              showInReports8: item?.options.nonLookup.optionalField8.showInReports,

              optionalField9: item?.options.nonLookup.optionalField9.alias,
              showToTeller9: item?.options.nonLookup.optionalField9.showToTeller,
              showInReports9: item?.options.nonLookup.optionalField9.showInReports,

              optionalField10: item?.options.nonLookup.optionalField10.alias,
              showToTeller10: item?.options.nonLookup.optionalField10.showToTeller,
              showInReports10: item?.options.nonLookup.optionalField10.showInReports,
            },
            data: item,
            separator: item?.narration?.separator
          };
        })
        // const LabelsTableData = await Promise.all(
        // );
    
        const table = document.querySelector(".labels-table") as HTMLElement;
        table?.setAttribute("options", JSON.stringify({ ...this.baseManageLabelsTableEl, rows: LabelsTableData }));
        table?.setAttribute("loading", "false");
    
        const search = document.getElementById("labels-search") as HTMLInputElement;
        search?.addEventListener("input", () => {
          table.setAttribute("search-options", JSON.stringify({
            searchKey: search.value,
            fields: [],
          }));
        });
      })

}


fecthMerchantNarrationFields() {
  this.merchantsService.getMerchantNarrationFields(`${environment.ICOLLECT_API_URL}/merchant-narration-fields?traceId=${uuidv4()}`, { headers: this.defaultHeader }).pipe(
    catchError((error) => {
      this.helpers.triggerToast(error?.error?.data?.uiMessage, "Merchant Narration Fields", "error");
      return EMPTY;
    })
  ).subscribe((data: any) => {
    this.allNarrationFields = (data?.data || []).map((item: any) => ({ label: item?.name, value: item?.id }))
    this.allNarrationFields = [{ label: "No Field", value: "none" }, ...this.allNarrationFields]

    this.fetchLabels()
  })
}

getNarrationFieldByValue(narrationField: string): string {
  const matched = this.allNarrationFields?.find((item: any) => item.value === narrationField) as any;
  return matched?.label || ""; 
}

onNarrationFieldChange(event: any, field: string) {
  let value = event?.detail?.value || ''
  this.updateStandardLabelsForm.get(field)?.setValue(value)
}

getNarrationField(field: string) {
  const control = this.updateStandardLabelsForm.get(field);
  return control?.value || '';
}



listenForAccountChanges() {
  this.setupMerchant.get('accountNumber')?.valueChanges.subscribe(() => {
    if (this.isAccountValid) {
      this.isAccountValid = false;
      // console.log('Input changed — verification reset');
    }
  });

  // const originalAccountNumber = this.initialAccountNumber;
  // this.updateMerchantForm.get('accountNumber')?.valueChanges.subscribe((newValue) => {
  //   if (this.isUpdatedAccountValid && newValue !== originalAccountNumber) {
  //     this.isUpdatedAccountValid = false;
  //     console.log('Input changed — verification reset', originalAccountNumber);
  //   }
  // });

  // this.addPayment.get('paymentAccountNumber')?.valueChanges.subscribe(() => {
  //   if (this.isPaymentAccountValid) {
  //     this.isPaymentAccountValid = false;
  //     // console.log('Input changed — verification reset');
  //   }
  // });     TO DO: restore

  // this.addPayment.get('minimumPercentage')?.valueChanges.subscribe(value => {
  //   if (value === '0') {
  //     this.requireMinimumAmount = false;
  //     this.addPayment.get('minimumPercentage')?.reset();
  //   }
  // });  TO DO: restore

  // this.addPayment.get('amountLimit')?.valueChanges.subscribe(value => {
  //   if (value === '0') {
  //     this.enableAmountLimit = false;
  //     this.addPayment.get('amountLimit')?.reset();
  //   }
  // });  TO DO: restore

  this.updatePaymentForm.get('paymentAccountNumber')?.valueChanges.subscribe(() => {
    if (this.isUpdatedPaymentAccountValid) {
      this.isUpdatedPaymentAccountValid = false;
      // console.log('Input changed — verification reset');
    }
  });
}

accountLookUp(bankAccountNumber: string, accountType: string) {
  this.fetchingAccountName = true;
  this.accountsService.lookupBankAccount(`${environment.ICOLLECT_API_URL}/bank-accounts/${bankAccountNumber}?traceId=${uuidv4()}`, {
    headers: this.defaultHeader,
  }).pipe(
    catchError((error) => {
      this.helpers.triggerToast(error?.error?.data?.uiMessage, "Accounts", "error")
      this.fetchingAccountName = false;

      return EMPTY
    })).subscribe((data: any) => {
      
      const bankAccountName = data?.data?.accountName;
      if (accountType === "accountNumber") {
        this.accountName = bankAccountName;
        this.isAccountValid = true;
      }
      if (accountType === "updatedAccountNumber") {
        this.accountName = bankAccountName;
        this.isUpdatedAccountValid = true;
        this.accountNameFound = true;
      }
      if (accountType === "paymentAccount") {
        this.paymentAccountName = bankAccountName;
        this.isPaymentAccountValid = true;
      }
      if (accountType === "updatePaymentAccount") {
        this.paymentAccountName = bankAccountName;
        this.isUpdatedPaymentAccountValid = true;
      }
      this.fetchingAccountName = false;

      })
}

viewMerchant(event: any) {
  this.merchantData = event.detail
  this.helpers.triggerDrawer("#merchant-drawer");
}

updateMerchant(event: any) {
  this.merchantData = event.detail
  this.isUpdatedAccountValid = true;
  this.isAccountValid = false;
  this.accountNameFound = false;
  // this.listenForAccountChanges();

  this.imagePreviewUrl2 = null;
  this.selectedFileName2 = '';
  this.selectedFile2 = null;
  [this.primaryContactCode, this.primaryPhoneNumber] = this.splitPhoneNumber(this.merchantData?.primaryContact.phone);
  [this.secondaryContactCode, this.secondaryPhoneNumber] = this.splitPhoneNumber(this.merchantData?.secondaryContact.phone);
  [this.technicalContactCode, this.technicalPhoneNumber] = this.splitPhoneNumber(this.merchantData?.technicalContact.phone);
  this.updateMerchantForm.patchValue({
    // logoUrl: this.merchantData.logoUrl,
    merchantName: this.merchantData?.merchant,
    merchantNamespace: this.merchantData?.namespace,
    accountNumber: this.merchantData?.accountNumber,
    primaryContactName: this.merchantData?.primaryContact.contactName,
    primaryPhoneNumber: this.primaryPhoneNumber,
    primaryEmail: this.merchantData?.primaryContact.email,
    secondaryContactName: this.merchantData?.secondaryContact.contactName,
    secondaryPhoneNumber: this.secondaryPhoneNumber,
    secondaryEmail: this.merchantData?.secondaryContact.email,
    technicalContactName: this.merchantData?.technicalContact.contactName,
    technicalPhoneNumber: this.technicalPhoneNumber,
    technicalEmail: this.merchantData?.technicalContact.email,

  })

  this.originalUpdateMerchantForm = this.updateMerchantForm.getRawValue();

  Object.keys(this.updateMerchantForm.controls).forEach(key => {
    const control = this.updateMerchantForm.get(key);
    control?.markAsPristine();
    control?.markAsUntouched();
    control?.updateValueAndValidity(); // to clear any stale errors
  });

  this.helpers.triggerPopup("#update-merchant-popup");

  const originalAccountNumber = this.merchantData?.accountNumber;
  this.updateMerchantForm.get('accountNumber')?.valueChanges.subscribe((newValue) => {
    if (this.isUpdatedAccountValid && newValue !== originalAccountNumber) {
      this.isUpdatedAccountValid = false;
    } else {
      this.isUpdatedAccountValid = true;
    }
  });

}

splitPhoneNumber(fullPhone: string): [string, string] {
  for (const code of this.knownCountryCodes.sort((a: any, b: any) => b.length - a.length)) {
    if (fullPhone.startsWith(code)) {
      return [code, '0' + fullPhone.slice(code.length)];
    }
  }
  return [this.settings.defaultCountryCode, fullPhone || ''];
}


viewPayment(event: any) {
  this.paymentData = event.detail
  this.helpers.triggerDrawer("#payment-drawer");
}

updatePayment(event: any) {
  this.paymentData = event.detail

  this.selectedPaymentFlow = this.paymentData?.paymentFlow || ''
  this.isSelectedPaymentFlowValid = true
  // console.log("this.paymentData: ", this.paymentData?.paymentAccount?.trim() !== '')
  // if (this.paymentData?.paymentAccount) {
  //   this.updateIsPaymentAccountSeparate = true;
  // } else {
  //   this.updateIsPaymentAccountSeparate = false;
  // }
  // if (this.paymentData?.partPaymentAllowed){
  //   this.updateAllowPartPayment = true;
  //   if (this.paymentData?.initialMinimumPercentage) {
  //     this.updateRequireMinimumAmount = true;
  //   } else {
  //     this.updateRequireMinimumAmount = false;
  //   }
  // } else {
  //   this.updateAllowPartPayment = false;
  // }
  // if (this.paymentData?.enableAmountLimit){
  //   this.updateEnableAmountLimit = true;
  // } else {
  //   this.updateEnableAmountLimit = false;
  // }
  // if (this.paymentData?.enableLookup) {
  //   this.updateAllowAccountLookup = true;
  //   if (this.paymentData?.serviceUrl) {
  //     this.updateAllowExternalAccountLookup = true;
  //   } else {
  //     this.updateAllowExternalAccountLookup = false;
  //   }
  // } else {
  //   this.updateAllowAccountLookup = false;
  // }
  // if (this.paymentData?.offlineIdentifier) {
  //   this.updateAllowOfflineProcessing = true;
  // } else {
  //   this.updateAllowOfflineProcessing = false;
  // }
  // if (this.paymentData?.enableMerchantReceipt) {
  //   this.updateEnableMerchantReceipt = true;
  // } else {
  //   this.updateEnableMerchantReceipt = false;
  // }

  this.updatePaymentForm.patchValue({
    paymentName: this.paymentData?.paymentName,
    paymentDescription: this.paymentData?.description,
    updateIsPaymentAccountSeparate: this.paymentData?.paymentAccount?.trim() !== '',
    paymentAccountNumber: this.paymentData?.paymentAccount,
    updateAllowPartPayment: this.paymentData?.partPaymentAllowed,
    updateRequireMinimumAmount: this.paymentData?.initialMinimumPercentage !== 0,
    minimumPercentage: this.paymentData?.initialMinimumPercentage,
    updateEnableAmountLimit: this.paymentData?.enableAmountLimit,
    amountLimit: this.paymentData?.amountLimit,
    updateAllowAccountLookup: this.paymentData?.enableLookup,
    updateAllowExternalAccountLookup: this.paymentData?.serviceUrl?.trim() !=='',
    serviceUrl: this.paymentData?.serviceUrl,
    updateAllowOfflineProcessing: this.paymentData?.offlineIdentifier?.trim() !== '',
    offlineTransactionIdentifier: this.paymentData?.offlineIdentifier,
    updateEnableMerchantReceipt: this.paymentData?.enableMerchantReceipt,
    merchantNamespace: this.paymentData?.merchantNamespace,
    id: this.paymentData?.id,
    merchantName: this.paymentData?.merchant
  })

  this.originalUpdatePaymentForm = this.updatePaymentForm.getRawValue();

  Object.keys(this.updateMerchantForm.controls).forEach(key => {
    const control = this.updateMerchantForm.get(key);
    control?.markAsPristine();
    control?.markAsUntouched();
    control?.updateValueAndValidity(); // to clear any stale errors
  });

  this.helpers.triggerPopup("#update-payment-popup"); 
}

editPayment() {
  this.updatePaymentForm.markAllAsTouched();
  const formValues = this.updatePaymentForm.value;

  const isSame = JSON.stringify(this.originalUpdatePaymentForm) === JSON.stringify(this.updatePaymentForm.getRawValue());
  if (isSame) {
    this.helpers.triggerToast('No changes detected. The form was not submitted.', "Edit Payment", "info")
    return
  }
  this.updatingPayment = true;
  const paymentId = formValues.id;

  const body = {
    "traceId": `${uuidv4()}`,
      "data": {
        "id": formValues.id,
        "name": formValues.paymentName,
        "description": formValues.paymentDescription,
        "merchantNamespace": formValues.merchantNamespace,
        "serviceUrl": formValues.serviceUrl,
        "bankAccount": formValues.paymentAccountNumber,
        "offlineIdentifier": formValues.offlineTransactionIdentifier,
        "partPaymentAllowed": formValues.updateAllowPartPayment,
        "enableLookup": formValues.updateAllowAccountLookup,
        "initialMinimumPercentage": formValues.minimumPercentage,
        "enableAmountLimit": formValues.updateEnableAmountLimit,
        "amountLimit": formValues.amountLimit,
        "paymentFlow": this.selectedPaymentFlow,
        "enableMerchantReceipt": formValues.updateEnableMerchantReceipt,
        "enableReceiptWhenIncomplete": formValues.updateEnableReceiptWhenIncomplete
      }
  }
  console.log("updatePaymentForm: ", body)

  this.paymentsService.updatePayments(`${environment.ICOLLECT_API_URL}/payments/${paymentId}`, body,
  { headers: this.defaultHeader }
  ).pipe(
    catchError((error) => {
      this.helpers.triggerToast(error?.error?.data?.uiMessage, "Edit Payment Details", "error")

      return EMPTY
    })).subscribe((res: any) => {

      this.helpers.triggerToast(res?.data?.uiMessage, "Edit Payment Details", "success")
      setTimeout(() => {
        this.updatingPayment = false;
        this.cancelButton2.nativeElement.click();
        this.refreshTable();
      }, 1500);
      })
}

deactivatePaymentModal(event: any) {
  this.paymentData = event.detail
  this.paymentIdToDeactivate =this.paymentData?.id;
  this.helpers.triggerPopup("#deactivate-payment-popup");
}

deactivatePayment() {
  const paymentId = this.paymentIdToDeactivate;


  this.paymentsService.deactivatePayments(`${environment.ICOLLECT_API_URL}/payments/${paymentId}?traceId=${uuidv4()}`,
  { headers: this.defaultHeader }
  ).pipe(
    catchError((error) => {
      this.helpers.triggerToast(error?.error?.data?.uiMessage, "Deactivate Merchant Payment", "error")
      // this.updatingMerchant = false;

      return EMPTY
    })).subscribe((res: any) => {

      this.helpers.triggerToast(res?.data?.uiMessage, "Deactivate Merchant Payment", "success")

      setTimeout(() => {
        // this.updatingMerchant = false;
        this.cancelButton3.nativeElement.click();
        this.refreshTable();
      }, 1500);
      })
}


editMerchant() {
  this.updatingMerchant = true;
  const formValues = this.updateMerchantForm.value;
  const isSame = JSON.stringify(this.originalUpdateMerchantForm) === JSON.stringify(this.updateMerchantForm.getRawValue());
  if (isSame && !this.selectedFile2) {
    // console.log("form remains unaltered", formValues)
    this.helpers.triggerToast('No changes detected. The form was not submitted.', "Edit Merchant", "info")
    this.updatingMerchant = false;
    return
  } else {
    if (!this.isUpdatedAccountValid) {
      this.updatingMerchant = false;
      return
    } else {
      this.updatingMerchant = true;

      const namespace = formValues.merchantNamespace;

      if (this.selectedFile2) {
        this.updatingMerchant = true;
        this.uploadLogo(namespace, this.selectedFile2)
        setTimeout(() => {
          this.updatingMerchant = false;
          this.cancelButton1.nativeElement.click();
          this.refreshTable();
        }, 1500);
      }
      

      if (!isSame) {
        this.updatingMerchant = true;
        const body = {
          "traceId": `${uuidv4()}`,
          "data": {
            "name": formValues.merchantName,
            "tin": "",
            "companyRegistrationNumber": "",
            "bankAccountNumber": formValues.accountNumber,
            "contact": 
              {
                "primary": {
                  "name": formValues.primaryContactName,
                  "email": formValues.primaryEmail,
                  "phone": this.primaryContactCode + formValues.primaryPhoneNumber.replace(/^0/, '')
                  // "phone": formValues.primaryPhoneNumber
                },
                "technical": {
                  "name": formValues.technicalContactName,
                  "email": formValues.technicalEmail,
                  "phone": this.technicalContactCode + formValues.technicalPhoneNumber.replace(/^0/, '')
                  // "phone": formValues.technicalPhoneNumber
                },
                "support": {
                  "name": formValues.secondaryContactName,
                  "email": formValues.secondaryEmail,
                  "phone": this.secondaryContactCode + formValues.secondaryPhoneNumber.replace(/^0/, '')
                  // "phone": formValues.secondaryPhoneNumber
                }
              }
            ,
            "location": {
              "country": "Ghana",
              "city": "Accra"
            }
          },
          "options": {}
        }
        
        this.merchantsService.updateMerchants(`${environment.ICOLLECT_API_URL}/merchants/${namespace}`, body,
        { headers: this.defaultHeader }
        ).pipe(
          catchError((error) => {
            this.helpers.triggerToast(error?.error?.data?.uiMessage, "Edit Merchant Details", "error")
            this.updatingMerchant = false;
      
            return EMPTY
          })).subscribe((res: any) => {
      
            this.helpers.triggerToast(res?.data?.uiMessage, "Edit Merchant Details", "success")

            setTimeout(() => {
              this.updatingMerchant = false;
              this.cancelButton1.nativeElement.click();
              this.refreshTable();
            }, 1500);
            })
      } 
    }
  }
}

refreshTable() {
  // this.getManageMerchantsTableEl = document.querySelectorAll(".merchants-table")[0]
  // this.getManageMerchantsTableEl?.setAttribute("options", JSON.stringify(this.baseManageMerchantsTableEl))
  // this.getManageMerchantsTableEl?.setAttribute("loading", "true")

  // this.getManagePaymentsTableEl = document.querySelectorAll(".payments-table")[0]
  // this.getManagePaymentsTableEl?.setAttribute("options", JSON.stringify(this.baseManagePaymentsTableEl))
  // this.getManagePaymentsTableEl?.setAttribute("loading", "true")

  // this.getManageLabelsTableEl = document.querySelectorAll(".labels-table")[0]
  // this.getManageLabelsTableEl?.setAttribute("options", JSON.stringify(this.baseManageLabelsTableEl))
  // this.getManageLabelsTableEl?.setAttribute("loading", "true")


  // this.fetchMerchants()
  // this.fetchPayments()
  // this.fetchLabels()
  this.refreshMerchants()
  this.refreshPayments()
  this.refreshLabels()
}

refreshLabels() {
  this.getManageLabelsTableEl = document.querySelectorAll(".labels-table")[0]
  this.getManageLabelsTableEl?.setAttribute("options", JSON.stringify(this.baseManageLabelsTableEl))
  this.getManageLabelsTableEl?.setAttribute("loading", "true")
  const search = document.getElementById("labels-search") as HTMLInputElement;
  search.value = ""
  this.fetchLabels()
}

refreshPayments() {
  this.getManagePaymentsTableEl = document.querySelectorAll(".payments-table")[0]
  this.getManagePaymentsTableEl?.setAttribute("options", JSON.stringify(this.baseManagePaymentsTableEl))
  this.getManagePaymentsTableEl?.setAttribute("loading", "true")
  const search = document.getElementById("payments-search") as HTMLInputElement;
  search.value = ""
  this.fetchPayments()
}

refreshMerchants() {
  this.getManageMerchantsTableEl = document.querySelectorAll(".merchants-table")[0]
  this.getManageMerchantsTableEl?.setAttribute("options", JSON.stringify(this.baseManageMerchantsTableEl))
  this.getManageMerchantsTableEl?.setAttribute("loading", "true")
  const search = document.getElementById("merchants-search") as HTMLInputElement;
  search.value = ""
  this.fetchMerchants()
}

updateLabels(event: any) {
  this.labelData = event.detail;

  console.log(this.labelData, 'Details')

  this.updateStandardLabelsForm.patchValue({
    merchantName: this.labelData.merchantName,
    merchantNamespace: this.labelData.merchantNamespace,
    addTransactionId: this.labelData.addRemarks,
    appendPaymentMethod: this.labelData.appendPaymentMethod,
    field1: this.labelData.field1,
    field2: this.labelData.field2,
    field3: this.labelData.field3,
    field4: this.labelData.field4,
    field1Length: this.labelData.field1Length,
    field2Length: this.labelData.field2Length,
    field3Length: this.labelData.field3Length,
    field4Length: this.labelData.field4Length,
    accountNumberAlias: this.labelData.accountNumberAlias,
    showAccountNumberAlias: this.labelData.showAccountNumberAlias,
    accountNameAlias: this.labelData.accountNameAlias,
    showAccountNameAlias: this.labelData.showAccountNameAlias,
    amountDueAlias: this.labelData.amountDueAlias,
    showAmountDueAlias: this.labelData.showAmountDueAlias,
    amountPaidAlias: this.labelData.amountPaidAlias,
    currencyAlias: this.labelData.currencyAlias,
    payerNameAlias: this.labelData.payerNameAlias,
    payerPhoneAlias: this.labelData.payerPhoneAlias,
    payerEmailAlias: this.labelData.payerEmailAlias,
    idTypeAlias: this.labelData.idTypeAlias,
    idNumberAlias: this.labelData.idNumberAlias,
    separator: this.labelData.separator
  })

  console.log(this.updateStandardLabelsForm, 'Details')

  // this.onNarrationFieldChange({ detail: { value: this.labelData.field1 } }, 'field1')

  this.updateLookupLabelsForm.patchValue({
    optionalField1: this.labelData.lookup.optionalField1,
    showToTeller1: this.labelData.lookup.showToTeller1,
    showInReports1: this.labelData.lookup.showInReports1,

    optionalField2: this.labelData.lookup.optionalField2,
    showToTeller2: this.labelData.lookup.showToTeller2,
    showInReports2: this.labelData.lookup.showInReports2,

    optionalField3: this.labelData.lookup.optionalField3,
    showToTeller3: this.labelData.lookup.showToTeller3,
    showInReports3: this.labelData.lookup.showInReports3,

    optionalField4: this.labelData.lookup.optionalField4,
    showToTeller4: this.labelData.lookup.showToTeller4,
    showInReports4: this.labelData.lookup.showInReports4,

    optionalField5: this.labelData.lookup.optionalField5,
    showToTeller5: this.labelData.lookup.showToTeller5,
    showInReports5: this.labelData.lookup.showInReports5,

    optionalField6: this.labelData.lookup.optionalField6,
    showToTeller6: this.labelData.lookup.showToTeller6,
    showInReports6: this.labelData.lookup.showInReports6,

    optionalField7: this.labelData.lookup.optionalField7,
    showToTeller7: this.labelData.lookup.showToTeller7,
    showInReports7: this.labelData.lookup.showInReports7,

    optionalField8: this.labelData.lookup.optionalField8,
    showToTeller8: this.labelData.lookup.showToTeller8,
    showInReport8: this.labelData.lookup.showInReport8,

    optionalField9: this.labelData.lookup.optionalField9,
    showToTeller9: this.labelData.lookup.showToTeller9,
    showInReports9: this.labelData.lookup.showInReports9,

    optionalField10: this.labelData.lookup.optionalField10,
    showToTeller10: this.labelData.lookup.showToTeller10,
    showInReports10: this.labelData.lookup.showInReports10,
  })

  this.updateNonLookupLabelsForm.patchValue({
    optionalField1: this.labelData.nonLookup.optionalField1,
    showToTeller1: this.labelData.nonLookup.showToTeller1,
    showInReports1: this.labelData.nonLookup.showInReports1,

    optionalField2: this.labelData.nonLookup.optionalField2,
    showToTeller2: this.labelData.nonLookup.showToTeller2,
    showInReports2: this.labelData.nonLookup.showInReports2,

    optionalField3: this.labelData.nonLookup.optionalField3,
    showToTeller3: this.labelData.lookup.showToTeller3,
    showInReports3: this.labelData.lookup.showInReports3,

    optionalField4: this.labelData.nonLookup.optionalField4,
    showToTeller4: this.labelData.nonLookup.showToTeller4,
    showInReports4: this.labelData.nonLookup.showInReports4,

    optionalField5: this.labelData.nonLookup.optionalField5,
    showToTeller5: this.labelData.nonLookup.showToTeller5,
    showInReports5: this.labelData.nonLookup.showInReports5,

    optionalField6: this.labelData.nonLookup.optionalField6,
    showToTeller6: this.labelData.nonLookup.showToTeller6,
    showInReports6: this.labelData.nonLookup.showInReports6,

    optionalField7: this.labelData.nonLookup.optionalField7,
    showToTeller7: this.labelData.lookup.showToTeller7,
    showInReports7: this.labelData.lookup.showInReports7,

    optionalField8: this.labelData.nonLookup.optionalField8,
    showToTeller8: this.labelData.nonLookup.showToTeller8,
    showInReport8: this.labelData.nonLookup.showInReport8,

    optionalField9: this.labelData.nonLookup.optionalField9,
    showToTeller9: this.labelData.nonLookup.showToTeller9,
    showInReports9: this.labelData.nonLookup.showInReports9,

    optionalField10: this.labelData.nonLookup.optionalField10,
    showToTeller10: this.labelData.nonLookup.showToTeller10,
    showInReports10: this.labelData.nonLookup.showInReports10,
  })

  this.originalUpdateStandardLabelsForm = this.updateStandardLabelsForm.getRawValue()
  this.originalUpdateLookupLabelsForm = this.updateLookupLabelsForm.getRawValue()
  this.originalUpdateNonLookupLabelsForm = this.updateNonLookupLabelsForm.getRawValue()

  Object.keys(this.updateStandardLabelsForm.controls).forEach(key => {
    const control = this.updateStandardLabelsForm.get(key);
    control?.markAsPristine();
    control?.markAsUntouched();
    control?.updateValueAndValidity(); // to clear any stale errors
  });

  Object.keys(this.updateLookupLabelsForm.controls).forEach(key => {
    const control = this.updateLookupLabelsForm.get(key);
    control?.markAsPristine();
    control?.markAsUntouched();
    control?.updateValueAndValidity(); // to clear any stale errors
  });

  Object.keys(this.updateNonLookupLabelsForm.controls).forEach(key => {
    const control = this.updateNonLookupLabelsForm.get(key);
    control?.markAsPristine();
    control?.markAsUntouched();
    control?.updateValueAndValidity(); // to clear any stale errors
  });

  // Set defaults
  this.narrationField1 = this.getNarrationFieldByValue(this.labelData.field1);
  this.narrationField2 = this.getNarrationFieldByValue(this.labelData.field2);
  this.narrationField3 = this.getNarrationFieldByValue(this.labelData.field3);
  this.narrationField4 = this.getNarrationFieldByValue(this.labelData.field4);

  this.narrationFieldListener();

  this.helpers.triggerPopup("#update-labels-popup");

}

uploadLogo(merchantNamespace: string, selectedFile: File | null) {
  if (!selectedFile) {
    console.error('No file selected.');
    return;
  }

  const formData = new FormData();
  formData.append('file', selectedFile);

  const headers = new HttpHeaders({
    Authorization: `Bearer eyJhbGciOiJSUzI1NiIsInR5cCIgOiAiSldUIiwia2lkIiA6ICJCVklHdFVTdUpoMWhVZElPS3NQV0xOSmVSVEx0SE9jcHZlc0xLTzYzWkhzIn0.eyJleHAiOjE3NTE1NDk2MTEsImlhdCI6MTc1MDY4NTYxMSwianRpIjoib25ydHJvOjM2N2Y4NGYxLTFjMTEtNDBjOS1hYzhmLWU1YjVlNmRkMGRmNCIsImlzcyI6Imh0dHBzOi8va2V5Y2xvYWsuZGV2LmdyZXlwYXJyb3QuaW8vcmVhbG1zL2ljb2xsZWN0LWJhbmstc3RhZmYiLCJhdWQiOiJhY2NvdW50Iiwic3ViIjoiODZlMWNlZGEtNGVmYy00NzdhLTgzODAtZjRlNmQ4MTRlMzdjIiwidHlwIjoiQmVhcmVyIiwiYXpwIjoid2ViIiwic2lkIjoiOWUwYWM0YWMtZjNmNy00NjIzLTg5MWUtYzc1YTIxMDZmNmRhIiwiYWNyIjoiMSIsImFsbG93ZWQtb3JpZ2lucyI6WyJodHRwOi8vMTcyLjE3LjAuMTo5MDgwIiwiaHR0cDovLzEyNy4wLjAuMTo4MDAwIl0sInJlYWxtX2FjY2VzcyI6eyJyb2xlcyI6WyJvZmZsaW5lX2FjY2VzcyIsImRlZmF1bHQtcm9sZXMtaWNvbGxlY3QgemFtYmlhIiwidW1hX2F1dGhvcml6YXRpb24iXX0sInJlc291cmNlX2FjY2VzcyI6eyJhY2NvdW50Ijp7InJvbGVzIjpbIm1hbmFnZS1hY2NvdW50IiwibWFuYWdlLWFjY291bnQtbGlua3MiLCJ2aWV3LXByb2ZpbGUiXX19LCJzY29wZSI6ImVtYWlsIHByb2ZpbGUgYnJhbmNoQ29kZSIsImJyYW5jaENvZGUiOiI0MTAyOSIsImVtYWlsX3ZlcmlmaWVkIjp0cnVlLCJuYW1lIjoiVGVsbGVyIDEiLCJwcmVmZXJyZWRfdXNlcm5hbWUiOiJ0ZWxsZXIxIiwiZ2l2ZW5fbmFtZSI6IlRlbGxlciIsImZhbWlseV9uYW1lIjoiMSIsImVtYWlsIjoibWF0ZXlAZ3JleXBhcnJvdC5pbyJ9.SlIM7KdpZr_6HzT0NFcboae5JC4fCzNPL50PY327TkGhS1fPPNUmdd5MTnCNQLNyjrLqa4dpm2F_c5Br0TVP8q32uiD2mnURCiQW76R5EP-lkZqDpvomZnkLrgqbyjKT7S7nV_x40Zg_OsHTmUd1Hg_CMw53J9V2mOnmYqHCOCXWLizbgTSGqW2vgghMY-YDE-gggIrVV6mqYhY-CRpQOY9jMYaZS8Nl5AnSthi-1jGXX6Y7nPqkuR6rYCv0otgB4Vtf7TpirxEmZLttVQMoG9Oyysaow4--uBfSy-ThRq6IdVhCAj31ftfxFdqH4K-rgkmWs1f0odHyTt2dLttzNA`,
    fileType: 'MERCHANT_LOGO',
    merchantNamespace: merchantNamespace
  });

  this.uploadsService.uploadFile(`${environment.ICOLLECT_API_URL}/uploads?traceId=${uuidv4()}`, formData,
  { headers: headers }
  ).pipe(
    catchError((error) => {
      this.helpers.triggerToast(error?.error?.data?.uiMessage, "Merchant Logo Upload", "error")

      return EMPTY
    })).subscribe((res: any) => {

      this.helpers.triggerToast(res?.data?.uiMessage, "Merchant Logo Upload", "success")

      })
}

narrationFieldListener() {
  this.updateStandardLabelsForm.get('field1')?.valueChanges.subscribe(value => {
    this.narrationField1 = this.getNarrationFieldByValue(value);
  });

  this.updateStandardLabelsForm.get('field2')?.valueChanges.subscribe(value => {
    this.narrationField2 = this.getNarrationFieldByValue(value);
  });

  this.updateStandardLabelsForm.get('field3')?.valueChanges.subscribe(value => {
    this.narrationField3 = this.getNarrationFieldByValue(value);
  });

  this.updateStandardLabelsForm.get('field4')?.valueChanges.subscribe(value => {
    this.narrationField4 = this.getNarrationFieldByValue(value);
  });
}


editLabels() {
  // this.updatingLabels = true;
  const updateStandardLabelsForm = this.updateStandardLabelsForm;
  const updateLookupLabelsForm = this.updateLookupLabelsForm;
  const updateNonLookupLabelsForm = this.updateNonLookupLabelsForm;

  const isUpdateStandardLabelsFormChanged = JSON.stringify(this.originalUpdateStandardLabelsForm) !== JSON.stringify(updateStandardLabelsForm.getRawValue());
  const isUpdateLookupLabelsFormChanged = JSON.stringify(this.originalUpdateLookupLabelsForm) !== JSON.stringify(updateLookupLabelsForm.getRawValue());
  const isUpdateNonoptionalLabelsFormChanged = JSON.stringify(this.originalUpdateNonLookupLabelsForm) !== JSON.stringify(updateNonLookupLabelsForm.getRawValue());
  const isAnyFormChanged = isUpdateStandardLabelsFormChanged || isUpdateLookupLabelsFormChanged || isUpdateNonoptionalLabelsFormChanged;

  if (!isAnyFormChanged) {
    this.helpers.triggerToast('No changes detected. The form was not submitted.', "Edit Labels", "info")
    // this.updatingLabels = false;
    return
  } else {
    const updateStandardLabelsFormValues = updateStandardLabelsForm.value;
    const updateLookupLabelsFormValues = updateLookupLabelsForm.value;
    const updateNonLookupLabelsFormValues = updateNonLookupLabelsForm.value;
    const merchantNamespace = updateStandardLabelsFormValues.merchantNamespace;

    console.log('updateStandardLabelsFormValues: ', updateNonLookupLabelsFormValues)

    const formatNumbers = (number: any) => {
      const format = parseInt(number)
      if (Number.isNaN(format)) {
        return 0
      }
      return Math.abs(format)
    }
    const totalFieldLength = formatNumbers(updateStandardLabelsFormValues.field1Length) + formatNumbers(updateStandardLabelsFormValues.field2Length) + formatNumbers(updateStandardLabelsFormValues.field3Length) + formatNumbers(updateStandardLabelsFormValues.field4Length)

    if (totalFieldLength > this.settings.customerFieldsNarrationLength) {
      this.helpers.triggerToast(`Please ensure the combined value of Field 1 length, Field 2 length, Field 3 length and Field 4 length is ${this.settings.customerFieldsNarrationLength} or less`, "Merchant Label Update", "warning")
      return
    }

    const body = {
      "traceId": `${uuidv4()}`,
      "data": {
        ...this.labelData?.data,
        "merchantName": updateStandardLabelsFormValues.merchantName,
        "narration": {
          "field1": updateStandardLabelsFormValues.field1 === "none" ? "" : updateStandardLabelsFormValues.field1,
          "field2": updateStandardLabelsFormValues.field2 === "none" ? "" : updateStandardLabelsFormValues.field2,
          "field3": updateStandardLabelsFormValues.field3 === "none" ? "" : updateStandardLabelsFormValues.field3,
          "field4": updateStandardLabelsFormValues.field4 === "none" ? "" : updateStandardLabelsFormValues.field4,
          "addRemarks": updateStandardLabelsFormValues.addTransactionId,
          "field1Length": updateStandardLabelsFormValues.field1Length,
          "field2Length": updateStandardLabelsFormValues.field2Length,
          "field3Length": updateStandardLabelsFormValues.field3Length,
          "field4Length": updateStandardLabelsFormValues.field4Length,
          "separator": updateStandardLabelsFormValues.separator
        },
        "accountName": {
          "alias": updateStandardLabelsFormValues.accountNameAlias,
          "showToTeller": updateStandardLabelsFormValues.showAccountNameAlias,
        },
        "accountNumber": {
          "alias": updateStandardLabelsFormValues.accountNumberAlias,
          "showToTeller": updateStandardLabelsFormValues.showAccountNumberAlias,
        },
        "currency": {
          "alias": updateStandardLabelsFormValues.currencyAlias,
        },
        "amountDue": {
          "alias": updateStandardLabelsFormValues.amountDueAlias,
          "showToTeller": updateStandardLabelsFormValues.showAmountDueAlias,
        },
        "amountPaid": {
          "alias": updateStandardLabelsFormValues.amountPaidAlias,
        },
        "payerName": {
          "alias": updateStandardLabelsFormValues.payerNameAlias,
        },
        "payerPhoneNumber": {
          "alias": updateStandardLabelsFormValues.payerPhoneAlias,
        },
        "payerEmail": {
          "alias": updateStandardLabelsFormValues.payerEmailAlias,
        },
        "idType": {
          "alias": updateStandardLabelsFormValues.idTypeAlias,
        },
        "idNumber": {
          "alias": updateStandardLabelsFormValues.idNumberAlias,
        },
        "options": {
          "lookup": {
            "optionalField1": {
              "alias": updateLookupLabelsFormValues.optionalField1,
              "showToTeller": updateLookupLabelsFormValues.showToTeller1,
              "showInReports": updateLookupLabelsFormValues.showInReports1,
            },
            "optionalField2": {
              "alias": updateLookupLabelsFormValues.optionalField2,
              "showToTeller": updateLookupLabelsFormValues.showToTeller2,
              "showInReports": updateLookupLabelsFormValues.showInReports2,
            },
            "optionalField3": {
              "alias": updateLookupLabelsFormValues.optionalField3,
              "showToTeller": updateLookupLabelsFormValues.showToTeller3,
              "showInReports": updateLookupLabelsFormValues.showInReports3,
            },
            "optionalField4": {
              "alias": updateLookupLabelsFormValues.optionalField4,
              "showToTeller": updateLookupLabelsFormValues.showToTeller4,
              "showInReports": updateLookupLabelsFormValues.showInReports4,
            },
            "optionalField5": {
              "alias": updateLookupLabelsFormValues.optionalField5,
              "showToTeller": updateLookupLabelsFormValues.showToTeller5,
              "showInReports": updateLookupLabelsFormValues.showInReports5,
            },
            "optionalField6": {
              "alias": updateLookupLabelsFormValues.optionalField6,
              "showToTeller": updateLookupLabelsFormValues.showToTeller6,
              "showInReports": updateLookupLabelsFormValues.showInReports6,
            },
            "optionalField7": {
              "alias": updateLookupLabelsFormValues.optionalField7,
              "showToTeller": updateLookupLabelsFormValues.showToTeller7,
              "showInReports": updateLookupLabelsFormValues.showInReports7,
            },
            "optionalField8": {
              "alias": updateLookupLabelsFormValues.optionalField8,
              "showToTeller": updateLookupLabelsFormValues.showToTeller8,
              "showInReports": updateLookupLabelsFormValues.showInReports8,
            },
            "optionalField9": {
              "alias": updateLookupLabelsFormValues.optionalField9,
              "showToTeller": updateLookupLabelsFormValues.showToTeller9,
              "showInReports": updateLookupLabelsFormValues.showInReports9,
            },
            "optionalField10": {
              "alias": updateLookupLabelsFormValues.optionalField10,
              "showToTeller": updateLookupLabelsFormValues.showToTeller10,
              "showInReports": updateLookupLabelsFormValues.showInReports10,
            },
          },
          "nonLookup": {
            "optionalField1": {
              "alias": updateNonLookupLabelsFormValues.optionalField1,
              "showToTeller": updateNonLookupLabelsFormValues.showToTeller1,
              "showInReports": updateNonLookupLabelsFormValues.showInReports1,
            },
            "optionalField2": {
              "alias": updateNonLookupLabelsFormValues.optionalField2,
              "showToTeller": updateNonLookupLabelsFormValues.showToTeller2,
              "showInReports": updateNonLookupLabelsFormValues.showInReports2,
            },
            "optionalField3": {
              "alias": updateNonLookupLabelsFormValues.optionalField3,
              "showToTeller": updateNonLookupLabelsFormValues.showToTeller3,
              "showInReports": updateNonLookupLabelsFormValues.showInReports3,
            },
            "optionalField4": {
              "alias": updateNonLookupLabelsFormValues.optionalField4,
              "showToTeller": updateNonLookupLabelsFormValues.showToTeller4,
              "showInReports": updateNonLookupLabelsFormValues.showInReports4,
            },
            "optionalField5": {
              "alias": updateNonLookupLabelsFormValues.optionalField5,
              "showToTeller": updateNonLookupLabelsFormValues.showToTeller5,
              "showInReports": updateNonLookupLabelsFormValues.showInReports5,
            },
            "optionalField6": {
              "alias": updateNonLookupLabelsFormValues.optionalField6,
              "showToTeller": updateNonLookupLabelsFormValues.showToTeller6,
              "showInReports": updateNonLookupLabelsFormValues.showInReports6,
            },
            "optionalField7": {
              "alias": updateNonLookupLabelsFormValues.optionalField7,
              "showToTeller": updateNonLookupLabelsFormValues.showToTeller7,
              "showInReports": updateNonLookupLabelsFormValues.showInReports7,
            },
            "optionalField8": {
              "alias": updateNonLookupLabelsFormValues.optionalField8,
              "showToTeller": updateNonLookupLabelsFormValues.showToTeller8,
              "showInReports": updateNonLookupLabelsFormValues.showInReports8,
            },
            "optionalField9": {
              "alias": updateNonLookupLabelsFormValues.optionalField9,
              "showToTeller": updateNonLookupLabelsFormValues.showToTeller9,
              "showInReports": updateNonLookupLabelsFormValues.showInReports9,
            },
            "optionalField10": {
              "alias": updateNonLookupLabelsFormValues.optionalField10,
              "showToTeller": updateNonLookupLabelsFormValues.showToTeller10,
              "showInReports": updateNonLookupLabelsFormValues.showInReports10,
            },
          }
        }
      }
    }

    console.log("body: ", body)
    this.updatingLabels = true;
    this.merchantsService.updateMerchantLabels(`${environment.ICOLLECT_API_URL}/merchant-labels/${merchantNamespace}`, body, {
      headers: this.defaultHeader,
    }).pipe(
      catchError((error) => {
        this.helpers.triggerToast(error?.error?.data?.uiMessage, "Merchant Label Update", "error")
        this.updatingLabels = false;
  
        return EMPTY
      })).subscribe((res: any) => {
  
        this.helpers.triggerToast(res?.data?.uiMessage, "Merchant Label Update", "success")
        this.updatingLabels = false;

        this.refreshLabels()
      })
  }
  
}


createMerchant() {
  const merchantFormData = this.setupMerchant.value;
  const contactFormData = this.contactForm.value;
  if (!this.displayingOtherContact) {
    this.otherContactForm.reset();
    this.secondaryContactCode = '';
    this.technicalContactCode = '';
  }
  const otherContactFormData = this.otherContactForm.value;
  console.log("merchantFormData: ", contactFormData)


  const body = {
        "traceId": `${uuidv4()}`,
        "data": {
          "name": merchantFormData.merchantName,
          "tin": "",
          "companyRegistrationNumber": "",
          "bankAccountNumber": merchantFormData.accountNumber,
          "contact":
            {
              "primary": {
                "name": contactFormData.contactName,
                "email": contactFormData.contactEmail,
                "phone": contactFormData.phoneNumber
                // "phone": this.primaryContactCode + contactFormData.phoneNumber.slice(1),
              },
              "technical": {
                "name": otherContactFormData.technicalContactName || "-",
                "email": otherContactFormData.technicalContactEmail || "-",
                "phone": otherContactFormData?.technicalPhoneNumber || "-"
                // "phone": otherContactFormData?.technicalPhoneNumber? this.technicalContactCode + otherContactFormData?.technicalPhoneNumber : this.primaryContactCode + contactFormData.phoneNumber
              },
              "support": {
                "name": otherContactFormData.secondaryContactName || "-",
                "email": otherContactFormData.secondaryContactEmail || "-",
                "phone": otherContactFormData?.secondaryPhoneNumber || "-"
                // "phone": this.secondaryContactCode + (otherContactFormData.secondaryPhoneNumber?.slice(1) || this.primaryContactCode + contactFormData.phoneNumber.slice(1)),
              }
            }
          ,
          "location": {
            "country": "Ghana",
            "city": "Accra"
          }
        },
        "options": {}
      }

      console.log("body: ", body)

  this.merchantsService.createMerchants(`${environment.ICOLLECT_API_URL}/merchants`, body, {
    headers: this.defaultHeader,
  }).pipe(
    tap((resp) => {
      const msg = resp?.data?.data?.uiMessage;
      this.helpers.triggerToast(msg, 'Create Merchant', 'success');
      console.log("Create Merchant: ", "success!")
    }),
    switchMap((resp: any) =>  {
      const merchantNamespace = resp?.data?.data?.id;
      console.log('merchantNamespace: ', merchantNamespace)

      if (!merchantNamespace) {
        this.helpers.triggerToast('Missing merchant namespace', 'Create Merchant', 'error');
        return EMPTY;
      }

      return this.createPayment(merchantNamespace).pipe(
        map((paymentResp) => ({ merchantNamespace, paymentResp }))
      );

      // this.helpers.triggerToast(resp?.data?.data?.uiMessage, "Create Merchant", "success")
      // this.uploadLogo(merchantNamespace, this.selectedFile1)
      // return this.createPayment(merchantNamespace)
    }),
    tap(({ merchantNamespace, paymentResp }) => {
      const msg = paymentResp?.data?.data?.uiMessage || 'Payment setup completed';
      this.helpers.triggerToast(msg, 'Create Payment', 'success');

      if (this.selectedFile1) {
        this.uploadLogo(merchantNamespace, this.selectedFile1);
      }
    }), 
    catchError((error) => {
      const source = error?.url?.includes('/payments') ? 'Create Payment' : 'Create Merchant';
      this.helpers.triggerToast(error?.error?.data?.uiMessage, source, "error")

      return EMPTY
    })).subscribe((resp: any) => {
      
      
      return
      })

}

countryCodeChange(event: any, contactType: string) {
  if (contactType === 'primary') {
    this.primaryContactCode = event.detail.value;
  }
  if (contactType === 'secondary') {
    this.secondaryContactCode = event.detail.value;
  }
  if (contactType === 'technical') {
    this.technicalContactCode = event.detail.value;
  }

}

createPayment(merchantNamespace: string) {
  // const addPaymentData = this.addPayment.value;
  const paymentForms = this.paymentForms.get('addPaymentForms') as FormArray;
const addPaymentData = paymentForms.at(0)?.value;
// console.log(firstFormValue);

  console.log("addPaymentData: ", addPaymentData)

  const body = {
    "traceId": `${uuidv4()}`,
    "data": {
      "name": addPaymentData.paymentName,
      "description": addPaymentData.paymentDescription,
      "merchantNamespace": merchantNamespace, 
      "serviceUrl": addPaymentData.serviceUrl,
      "bankAccount": addPaymentData.paymentAccountNumber,
      "offlineIdentifier": addPaymentData.offlineTransactionIdentifier,
      "partPaymentAllowed": this.allowPartPayment,
      "enableLookup": this.allowAccountLookup,
      "initialMinimumPercentage": addPaymentData.minimumPercentage,
      "enableAmountLimit": this.enableAmountLimit,
      "amountLimit": addPaymentData.amountLimit,
      "paymentFlow": "LOOKUP",
      "enableMerchantReceipt": this.enableMerchantReceipt
    }
  }

  console.log("body: ", body)

  return this.paymentsService.createPayments(`${environment.ICOLLECT_API_URL}/payment?traceId=${uuidv4()}`, body, {
      headers: this.defaultHeader,
    })
  // this.paymentsService.createPayments(`${environment.ICOLLECT_API_URL}/payment?traceId=${uuidv4()}`, body, {
  //   headers: this.defaultHeader,
  // }).pipe(
  //   catchError((error) => {
  //     this.helpers.triggerToast(error?.error?.data?.uiMessage, "Create Payment", "error")

  //     return EMPTY
  //   })).subscribe((res: any) => {
      
  //     this.helpers.triggerToast(res?.data?.data?.uiMessage, "Create Payment", "success")

  //     })
}

  //2302116389747
  triggerAddPayment() {
    this.selectedMerchant = ''
    this.isSelectedMerchantValid = true
    this.selectedPaymentFlow = ''
    this.isSelectedPaymentFlowValid = true
    this.updatePaymentForm.reset()
    this.helpers.triggerPopup("#add-payment-popup");
  }

  addNewPayment() {
    this.updatePaymentForm.markAllAsTouched();
    const formValues = this.updatePaymentForm.value;

    // if (!this.updatePaymentForm.valid) {
    //   return
    // }

    if (this.selectedMerchant === "") {
      this.isSelectedMerchantValid = false
      return
    } else {
      this.isSelectedMerchantValid = true
    }

    if (this.selectedPaymentFlow === "") {
      this.isSelectedPaymentFlowValid = false
      return
    } else {
      this.isSelectedPaymentFlowValid = true
    }

    const body = {
      "traceId": `${uuidv4()}`,
      "data": {
        "name": formValues.paymentName,
        "description": formValues.paymentDescription,
        "merchantNamespace": this.selectedMerchant,
        "serviceUrl": formValues.serviceUrl || '',
        "bankAccount": formValues.paymentAccountNumber || '',
        "offlineIdentifier": formValues.offlineTransactionIdentifier || '',
        "partPaymentAllowed": formValues.updateAllowPartPayment || false,
        "enableLookup": formValues.updateAllowAccountLookup || false,
        "initialMinimumPercentage": formValues.minimumPercentage || 0,
        "enableAmountLimit": formValues.updateEnableAmountLimit || false,
        "amountLimit": formValues.amountLimit || 0,
        "paymentFlow": this.selectedPaymentFlow,
        "enableMerchantReceipt": formValues.updateEnableMerchantReceipt || false,
        "enableReceiptWhenIncomplete": formValues.updateEnableReceiptWhenIncomplete || false
      }
    }

    this.isAddingPayment = true;
    this.paymentsService.createPayments(`${environment.ICOLLECT_API_URL}/payments`, body,
      { headers: this.defaultHeader }
    ).pipe(
      catchError((error) => {
        this.helpers.triggerToast(error?.error?.data?.uiMessage, "Add Payment Details", "error")
        this.isAddingPayment = false;
        return EMPTY
      })).subscribe((res: any) => {
        this.helpers.triggerToast(res?.data?.uiMessage, "Add Payment Details", "success")
        setTimeout(() => {
          this.isAddingPayment = false;
          this.helpers.closePopup("#add-payment-popup");
          this.refreshPayments();
        }, 1500);
      })
  }

  targetPaymentToDelete: number = -1
  openDeletePaymentPopup(selector: string, transactionIndex: number) {
    this.targetPaymentToDelete = transactionIndex
    this.helpers.triggerPopup(selector)
  }

  deletePayment() {
    if (this.targetPaymentToDelete >= 0 && this.targetPaymentToDelete < this.addPaymentFormArray.length) {
      this.addPaymentFormArray.removeAt(this.targetPaymentToDelete);
      this.targetPaymentToDelete = -1
    }
  }
}
