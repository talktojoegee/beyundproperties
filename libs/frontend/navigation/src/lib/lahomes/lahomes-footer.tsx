export function LahomesFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container-fluid">
        <div className="row">
          <div className="col-12 text-center">
            © {year} Workspace Engine. Property management platform.
          </div>
        </div>
      </div>
    </footer>
  );
}
