package io.greyparrot;

import org.kie.kogito.Model;
import io.greyparrot.dto.Loan;

// This class acts as a type-safe container for your process variables.
public class LoanMonitoringProcessModel implements Model {

    // This field MUST match the name of your process variable ("loan")
    private Loan loan;

    // Standard getters and setters are required for Kogito to work with the model.
    public Loan getLoan() {
        return loan;
    }

    public void setLoan(Loan loan) {
        this.loan = loan;
    }
}