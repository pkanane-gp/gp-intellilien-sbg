# Dynamic Loan Recovery Process - Test Plan

## Test Scenarios for DMN Rules

To verify the loan recovery process works dynamically, we need to test all 3 DMN decision outcomes:

### Test Scenario 1: Under Payment
- **Loan Amount**: $10,000.00
- **Expected Payment**: $1,000.00 (monthly installment)
- **Actual Deposit**: $750.00
- **Expected DMN Result**: "Under Payment"
- **Expected Action**: Send reminder notification to customer

### Test Scenario 2: Exact Payment
- **Loan Amount**: $10,000.00
- **Expected Payment**: $1,000.00 (monthly installment)  
- **Actual Deposit**: $1,000.00
- **Expected DMN Result**: "Exact Payment"
- **Expected Action**: Process standard loan repayment

### Test Scenario 3: Overpayment
- **Loan Amount**: $10,000.00
- **Expected Payment**: $1,000.00 (monthly installment)
- **Actual Deposit**: $1,250.00
- **Expected DMN Result**: "Overpayment" 
- **Expected Action**: Process excess payment

## Required Loan Data Setup

For dynamic testing, we need these loan records created:

```json
{
  "account_id": "ACC_001_TEST",
  "loan_id": "LOAN_BCB_001",
  "loan_type": "BCB_TRADE_LOAN",
  "status": "Active",
  "outstanding_balance": 10000.00,
  "monthly_payment_amount": 1000.00
}
```

## Test Deposit Payloads

### Under Payment Test
```json
{
  "transaction_id": "TXN_UNDER_001",
  "account_id": "ACC_001_TEST",
  "amount": 750.00,
  "transaction_type": "DEPOSIT",
  "currency": "USD",
  "timestamp": "2025-08-22T09:00:00Z",
  "source": "ONLINE_BANKING"
}
```

### Exact Payment Test
```json
{
  "transaction_id": "TXN_EXACT_001", 
  "account_id": "ACC_001_TEST",
  "amount": 1000.00,
  "transaction_type": "DEPOSIT",
  "currency": "USD",
  "timestamp": "2025-08-22T09:00:00Z",
  "source": "ONLINE_BANKING"
}
```

### Overpayment Test
```json
{
  "transaction_id": "TXN_OVER_001",
  "account_id": "ACC_001_TEST", 
  "amount": 1250.00,
  "transaction_type": "DEPOSIT",
  "currency": "USD",
  "timestamp": "2025-08-22T09:00:00Z",
  "source": "ONLINE_BANKING"
}
```

## Verification Steps

1. Create loan record in loan service
2. Send deposit webhook payload
3. Verify FetchLoanDetails service retrieves correct expected amount
4. Verify DMN evaluation produces correct decision
5. Verify ExecuteDebitAction performs appropriate action
6. Check logs for complete workflow execution