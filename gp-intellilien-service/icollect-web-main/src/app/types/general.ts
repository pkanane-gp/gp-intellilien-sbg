export type MerchantPayment = {
  id: string;
  name: string;
  merchantNamespace: string;
  description: string;
  merchantName: string;
  bankAccount: string;
  serviceUrl: string;
  offlineIdentifier: string;
  partPaymentAllowed: boolean;
  enableLookup: boolean;
  initialMinimumPercentage: number;
  enableAmountLimit: boolean;
  amountLimit: number;
  active: boolean;
  paymentFlow: "LOOKUP" | "SUBSIDIARIES" | "PETRA";
  createdAt: string;
  updatedAt: string;
};

type FieldAliasConfig = {
  alias: string;
  showToTeller?: boolean;
  showInReports?: boolean;
};

type OptionalFields = {
  optionalField1: FieldAliasConfig;
  optionalField2: FieldAliasConfig;
  optionalField3: FieldAliasConfig;
  optionalField4: FieldAliasConfig;
  optionalField5: FieldAliasConfig;
  optionalField6: FieldAliasConfig;
  optionalField7: FieldAliasConfig;
  optionalField8: FieldAliasConfig;
  optionalField9: FieldAliasConfig;
  optionalField10: FieldAliasConfig;
};

export type MerchantLabels = {
  merchantName: string;
  namespace: string;
  narration: {
    field1: string;
    field2: string;
    field3: string;
    addRemarks: boolean;
    appendPaymentMethod: boolean;
    field1Length: number;
    field2Length: number;
    field3Length: number;
    separator: string;
  };
  accountName: FieldAliasConfig;
  accountNumber: FieldAliasConfig;
  currency: {
    alias: string;
  };
  amountDue: FieldAliasConfig;
  amountPaid: FieldAliasConfig;
  payerName: FieldAliasConfig;
  payerPhoneNumber: FieldAliasConfig;
  payerEmail: FieldAliasConfig;
  idType: FieldAliasConfig;
  idNumber: FieldAliasConfig;
  options: {
    lookup: OptionalFields;
    nonLookup: OptionalFields;
  };
};

export type SystemSettings = {
  expiryForPendingApprovalDuration: number;
  transactionRetryDuration: number;
  receiptNumberPrefix: string;
  EnableInternalBranchAccountLookup: boolean;
  DefaultAvailableBalanceForInternalBranchAccountLookup: number;
  defaultCurrency: string;
  maximumNumberOfTransactionsInOnePosting: number;
  merchantNamespaceLength: number;
  defaultNarrationSeparator: string;
  showPhoneNumberWarningMessageOnTransactionTillKey: boolean;
  receiptWatermarkUrl: string;
  fileProcessingCron: string;
  defaultSegmentCode: string;
  maximumNarrationLength: number;
  narrationPaymentInformationLength: number;
  customerFieldsNarrationLength: number
  defaultCountryCode: string
}

export type AccountLookup = {
  currency: string;
  accountNumber: string;
  invoiceNumber?: string;
  accountName: string;
  accountPhoneNumber: string;
  accountEmail: string;
  accountBalance: string;
  balanceDate: string;
  paymentDueDate: string;
  description: string;
  invoices: any[];
  payments: any[];
  items: {
    name: string;
    amount: string;
  }[];
  options: {
    initialMinimumPaymentMade: boolean;
    supportsCheque: boolean;
  };
};

// Subsidiaries
export type Subsidiary = {
  id: string;
  name: string;
  website: string;
  logoURL: string;
  alias: string;
  applications: SubApplication[];
};

export type SubApplication = {
  id: string;
  name: string;
  displayName: string;
  supportsCheque: boolean;
  formFields: FormField[];
};

type FormField = {
  id: string;
  name: string;
  type: FieldType;
  required: boolean;
  possibleValues: string[];
};

type FieldType =
  | 'alphanumeric'
  | 'alpha_dash'
  | 'alpha_dash'
  | `date:${string}`
  | `in:${string}`;