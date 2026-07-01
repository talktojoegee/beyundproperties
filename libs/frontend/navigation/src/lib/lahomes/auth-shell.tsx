import { ReactNode } from 'react';

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="authentication-bg min-vh-100">
      <div className="account-pages pt-2 pt-sm-5 pb-4 pb-sm-5">{children}</div>
    </div>
  );
}

export function AuthRedirecting() {
  return (
    <AuthShell>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-xl-5">
            <div className="card auth-card">
              <div className="card-body px-3 py-5 text-center">
                <div
                  className="spinner-border text-danger mb-3"
                  role="status"
                  aria-hidden="true"
                />
                <p className="fw-semibold mb-1">Signing you in</p>
                <p className="text-muted mb-0">
                  Taking you to your workspace...
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AuthShell>
  );
}
