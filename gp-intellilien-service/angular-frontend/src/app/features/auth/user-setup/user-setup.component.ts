import { Component, Inject, OnInit, PLATFORM_ID } from "@angular/core";
import { CommonModule, isPlatformBrowser } from "@angular/common";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { AuthService } from "../../../shared/services/auth/auth.service";
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";
import { filter, take, timeout } from "rxjs/operators";

// Interface for JWT payload
interface JWTPayload {
  email?: string;
  user_metadata?: {
    email?: string;
    organization_name?: string;
    full_name?: string;
  };
  app_metadata?: {
    organization_name?: string;
  };
  organization_name?: string;
  [key: string]: unknown;
}

@Component({
  selector: "app-user-setup",
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: "./user-setup.component.html",
  styleUrls: ["./user-setup.component.css"],
})
export class UserSetupComponent implements OnInit {
  setupForm: FormGroup;
  mfaForm: FormGroup;
  currentStep = 1;
  totalSteps = 3;
  loading = false;
  private isBrowser: boolean;
  error: string | null = null;
  success: string | null = null;

  // MFA setup data
  qrCodeSvg: SafeHtml | null = null;
  secret: string | null = null;
  factorId: string | null = null;

  // User invitation data
  invitationToken: string | null = null;
  userEmail: string | null = null;
  organizationName: string | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private sanitizer: DomSanitizer,
    @Inject(PLATFORM_ID) platformId: object,
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    this.setupForm = this.fb.group({
      password: ["", [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/),
      ]],
      confirmPassword: ["", Validators.required],
    }, { validators: this.passwordMatchValidator });

    this.mfaForm = this.fb.group({
      code: ["", [
        Validators.required,
        Validators.minLength(6),
        Validators.maxLength(6),
      ]],
    });
  }

  ngOnInit(): void {
    console.log("🚀 UserSetupComponent initialized");

    // SSR-friendly approach: Check for invitation data after browser hydration
    if (this.isBrowser) {
      // Wait for browser hydration to complete before checking URL fragment
      setTimeout(() => {
        this.checkInvitationData();
      }, 100);
    } else {
      // During SSR, just mark as loading
      this.loading = true;
    }
  }

  private checkInvitationData(): void {
    console.log("🔍 Checking invitation data in browser...");

    // Check for Supabase invitation flow in URL fragment first
    this.route.fragment.pipe(take(1)).subscribe((fragment) => {
      console.log("🔍 URL fragment:", fragment);

      if (fragment) {
        const fragmentParams = new URLSearchParams(fragment);
        const accessToken = fragmentParams.get("access_token");
        const tokenType = fragmentParams.get("token_type");
        const type = fragmentParams.get("type");

        console.log("📋 Fragment params:", {
          accessToken: !!accessToken,
          tokenType,
          type,
        });

        if (accessToken && type === "invite") {
          console.log("✅ Supabase invitation detected in URL fragment");
          // User has been automatically verified by Supabase and is now authenticated
          this.handleSupabaseInvitation();
          return;
        }
      }

      // Check query parameters for manual token (fallback) only if no fragment
      this.route.queryParams.pipe(take(1)).subscribe((params) => {
        console.log("🔍 Query params:", params);
        this.invitationToken = params["token"];
        this.userEmail = params["email"];

        if (this.invitationToken) {
          console.log(
            "🔍 Manual invitation token detected:",
            this.invitationToken,
          );
          this.verifyInvitation();
        } else if (!fragment) {
          // Check if user is authenticated via Supabase (invitation flow)
          console.log(
            "🔍 No URL data found, checking if user is authenticated via Supabase...",
          );
          this.checkSupabaseSession();
        }
      });
    });
  }

  private checkSupabaseSession(): void {
    // Wait a moment for auth state to settle, then check if user is authenticated
    setTimeout(() => {
      if (this.isBrowser) {
        // Try to get user info from auth service or wait for it to load
        this.authService.userProfileLoaded$.pipe(take(1)).subscribe(
          (loaded) => {
            const currentUser = this.authService.getCurrentUser();
            if (currentUser) {
              console.log("✅ User found in auth service:", currentUser);
              this.userEmail = currentUser.email;
              this.organizationName = currentUser.organization_name;
              this.loading = false;
            } else {
              // If no user profile yet, try to get session directly from Supabase
              this.getSupabaseSessionInfo();
            }
          },
        );
      } else {
        this.error =
          "Invalid invitation link. Please contact your administrator.";
      }
    }, 1000); // Give auth service time to process the session
  }

  private async getSupabaseSessionInfo(): Promise<void> {
    try {
      // Get session info directly from Supabase
      const session = await this.authService.getCurrentSession() as {
        user?: {
          id: string;
          email?: string;
          user_metadata?: Record<string, unknown>;
          app_metadata?: Record<string, unknown>;
        };
      } | null;

      if (session && session.user) {
        console.log("✅ Supabase session found:", session.user);
        this.userEmail = session.user.email || "";

        // Try to get organization name from user metadata
        this.organizationName =
          (session.user.user_metadata?.["organization_name"] as string) ||
          (session.user.app_metadata?.["organization_name"] as string) ||
          "Your Organization";

        this.loading = false;
        console.log("✅ User info extracted from Supabase session:", {
          email: this.userEmail,
          organization: this.organizationName,
        });
      } else {
        console.log("❌ No Supabase session found");
        this.error =
          "Invalid invitation link. Please contact your administrator.";
        this.loading = false;
      }
    } catch (error) {
      console.error("Error getting Supabase session:", error);
      this.error =
        "Invalid invitation link. Please contact your administrator.";
      this.loading = false;
    }
  }

  private handleSupabaseInvitation(): void {
    // When Supabase redirects after invitation verification, the user is already logged in
    // We need to handle the session and extract user information
    this.loading = true;

    // Get the current fragment and extract user info
    this.route.fragment.pipe(take(1)).subscribe((fragment) => {
      if (fragment) {
        this.extractUserInfoFromFragment(fragment);
      } else {
        this.error =
          "Unable to retrieve user information. Please try the invitation link again.";
        this.loading = false;
      }
    });
  }

  private extractUserInfoFromFragment(fragment: string): void {
    try {
      const fragmentParams = new URLSearchParams(fragment);
      const accessToken = fragmentParams.get("access_token");

      if (accessToken) {
        console.log("🔍 Decoding JWT token for user info...");
        // Decode JWT to extract user metadata
        const payload = this.decodeJWT(accessToken);
        console.log("📋 JWT payload:", payload);

        if (payload) {
          // Extract email from payload
          this.userEmail = payload.email || payload.user_metadata?.email || "";

          // Try to extract organization name from various possible locations
          this.organizationName = payload.user_metadata?.organization_name ||
            payload.app_metadata?.organization_name ||
            payload.organization_name ||
            "Your Organization";

          if (this.userEmail) {
            this.loading = false;
            console.log("✅ User info extracted from JWT:", {
              email: this.userEmail,
              organization: this.organizationName,
            });
            return;
          } else {
            console.warn("⚠️ No email found in JWT payload");
          }
        } else {
          console.warn("⚠️ Failed to decode JWT payload");
        }
      } else {
        console.warn("⚠️ No access token found in URL fragment");
      }
    } catch (error) {
      console.error("Error extracting user info from fragment:", error);
    }

    // Fallback: try to get user info from auth service if available
    if (this.isBrowser && this.authService.isAuthenticated()) {
      const currentUser = this.authService.getCurrentUser();
      if (currentUser) {
        this.userEmail = currentUser.email;
        this.organizationName = currentUser.organization_name;
        this.loading = false;
        console.log("✅ User info extracted from auth service:", {
          email: this.userEmail,
          organization: this.organizationName,
        });
        return;
      }
    }

    // Final fallback: show error
    this.error =
      "Unable to retrieve user information. Please try the invitation link again.";
    this.loading = false;
    console.error("❌ No user found after invitation verification");
  }

  private decodeJWT(token: string): JWTPayload | null {
    try {
      const base64Url = token.split(".")[1];
      const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
      const jsonPayload = decodeURIComponent(
        atob(base64).split("").map(function (c) {
          return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(""),
      );
      return JSON.parse(jsonPayload) as JWTPayload;
    } catch (error) {
      console.error("Error decoding JWT:", error);
      return null;
    }
  }

  passwordMatchValidator(group: FormGroup) {
    const password = group.get("password");
    const confirmPassword = group.get("confirmPassword");

    if (
      password && confirmPassword && password.value !== confirmPassword.value
    ) {
      return { passwordMismatch: true };
    }
    return null;
  }

  verifyInvitation(): void {
    if (!this.invitationToken) return;

    this.loading = true;
    this.authService.verifyInvitation(this.invitationToken).subscribe({
      next: (response) => {
        // Since verifyInvitation is a placeholder, handle the response appropriately
        const responseData = response as { success: boolean; message: string; email?: string; organization_name?: string };
        this.userEmail = responseData.email || this.userEmail;
        this.organizationName = responseData.organization_name || this.organizationName;
        this.loading = false;
      },
      error: (err) => {
        this.error = "Invalid or expired invitation link.";
        this.loading = false;
        console.error(err);
      },
    });
  }

  nextStep(): void {
    if (this.currentStep === 1 && this.setupForm.valid) {
      this.setupPassword();
    } else if (this.currentStep === 2) {
      this.setupMFA();
    } else if (this.currentStep === 3) {
      this.completeMFA();
    }
  }

  setupPassword(): void {
    if (!this.setupForm.valid) return;

    this.loading = true;
    this.error = null;

    const { password } = this.setupForm.value;

    // For Supabase invitation flow, check if we have user info from JWT
    if (this.userEmail && this.organizationName) {
      console.log(
        "✅ User info available from JWT, proceeding with password update",
      );
      // User came through Supabase invitation and we have their info
      this.updateUserPassword(password);
    } else if (this.authService.isAuthenticated()) {
      // User is already authenticated from Supabase invitation, just update password
      console.log("✅ User authenticated, proceeding with password update");
      this.updateUserPassword(password);
    } else if (this.invitationToken) {
      // Fallback for manual token verification
      console.log("🔄 Using manual invitation token");
      this.authService.completeInvitation(this.invitationToken, password)
        .subscribe({
          next: () => {
            this.currentStep = 2;
            this.loading = false;
            this.success = "Password set successfully! Now let's set up MFA.";
          },
          error: (err) => {
            this.error = "Failed to set password. Please try again.";
            this.loading = false;
            console.error(err);
          },
        });
    } else {
      console.error("❌ No valid invitation data found");
      this.error =
        "No valid invitation found. Please use the invitation link sent to your email.";
      this.loading = false;
    }
  }

  private updateUserPassword(password: string): void {
    // Use Supabase's updateUser method to set the password for invited users
    this.authService.updateUserPassword(password).subscribe({
      next: () => {
        this.currentStep = 2;
        this.loading = false;
        this.success = "Password set successfully! Now let's set up MFA.";
      },
      error: (err) => {
        this.error = "Failed to set password. Please try again.";
        this.loading = false;
        console.error("Password update error:", err);
      },
    });
  }

  setupMFA(): void {
    this.loading = true;
    this.error = null;

    this.authService.enrollMfa().subscribe({
      next: ({ qr_code_svg, secret, factorId }) => {
        this.qrCodeSvg = this.sanitizer.bypassSecurityTrustHtml(qr_code_svg);
        this.secret = secret;
        this.factorId = factorId;
        this.currentStep = 3;
        this.loading = false;
      },
      error: (err) => {
        this.error = "Failed to start MFA enrollment. Please try again.";
        this.loading = false;
        console.error(err);
      },
    });
  }

  completeMFA(): void {
    if (!this.mfaForm.valid) return;

    this.loading = true;
    this.error = null;

    const { code } = this.mfaForm.value;

    if (!this.factorId) {
      this.error = "MFA setup error: Missing factor ID. Please try again.";
      this.loading = false;
      return;
    }

    this.authService.completeMfaSetup(this.factorId, code).subscribe({
      next: () => {
        this.success = "🎉 Setup complete! Welcome to GP Brokerage BackOffice!";
        this.loading = false;

        // Wait for auth service to properly update user profile state before redirecting
        setTimeout(() => {
          console.log("🔍 Checking auth state after MFA completion...");
          console.log(
            "🔍 isAuthenticated():",
            this.authService.isAuthenticated(),
          );
          console.log(
            "🔍 getCurrentUser():",
            this.authService.getCurrentUser(),
          );
          console.log(
            "🔍 userProfileLoaded:",
            this.authService.isUserProfileLoaded,
          );

          // Check if user is properly authenticated before redirecting
          if (this.authService.isAuthenticated()) {
            console.log(
              "✅ User authenticated after MFA setup, redirecting to dashboard",
            );
            this.router.navigate(["/dashboard"]);
          } else {
            console.log(
              "⚠️ User not fully authenticated after MFA setup, waiting for profile to load",
            );
            // Wait for user profile to be loaded with timeout
            this.authService.userProfileLoaded$.pipe(
              filter((loaded) => loaded && this.authService.isAuthenticated()),
              take(1),
              timeout(5000), // 5 second timeout
            ).subscribe({
              next: () => {
                console.log(
                  "✅ User profile loaded after MFA setup, redirecting to dashboard",
                );
                this.router.navigate(["/dashboard"]);
              },
              error: () => {
                console.log(
                  "⚠️ Timeout waiting for auth state, trying fallback navigation",
                );
                // Fallback: try to navigate anyway, let the auth guard handle it
                this.router.navigate(["/dashboard"]).catch(() => {
                  // If dashboard navigation fails, redirect to login
                  console.log(
                    "🔄 Dashboard navigation failed, redirecting to login",
                  );
                  this.router.navigate(["/login"]);
                });
              },
            });
          }
        }, 1000); // Reduced timeout but added proper auth check
      },
      error: (err) => {
        // Provide more specific error messages
        let errorMessage = "Failed to verify MFA code. Please try again.";

        if (err.message && err.message.includes("Invalid TOTP code")) {
          errorMessage =
            "Invalid verification code. Please check your authenticator app and try again.";
        } else if (err.message && err.message.includes("expired")) {
          errorMessage =
            "Verification code has expired. Please enter the current code from your authenticator app.";
        }

        this.error = errorMessage;
        this.loading = false;
        console.error("MFA completion error:", err);
      },
    });
  }

  previousStep(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
      this.error = null;
      this.success = null;
    }
  }

  getStepTitle(): string {
    switch (this.currentStep) {
      case 1:
        return "Set Your Password";
      case 2:
        return "Set Up Multi-Factor Authentication";
      case 3:
        return "Verify Your Authenticator";
      default:
        return "User Setup";
    }
  }

  getStepDescription(): string {
    switch (this.currentStep) {
      case 1:
        return "Create a secure password for your account";
      case 2:
        return "Set up multi-factor authentication for enhanced security";
      case 3:
        return "Enter the 6-digit code from your authenticator app";
      default:
        return "";
    }
  }

  // Helper methods for password validation in template
  hasLowercase(password: string): boolean {
    return /[a-z]/.test(password || "");
  }

  hasUppercase(password: string): boolean {
    return /[A-Z]/.test(password || "");
  }

  hasNumber(password: string): boolean {
    return /\d/.test(password || "");
  }

  copySecret(): void {
    if (this.secret) {
      navigator.clipboard.writeText(this.secret).then(() => {
        console.log("Secret copied to clipboard");
        // You could show a temporary success message here
      }).catch((err) => {
        console.error("Failed to copy secret:", err);
        // Fallback for older browsers
        if (this.secret) {
          this.fallbackCopyTextToClipboard(this.secret);
        }
      });
    }
  }

  private fallbackCopyTextToClipboard(text: string): void {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.position = "fixed";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    try {
      document.execCommand("copy");
      console.log("Secret copied to clipboard (fallback)");
    } catch (err) {
      console.error("Fallback copy failed:", err);
    }

    document.body.removeChild(textArea);
  }
}
