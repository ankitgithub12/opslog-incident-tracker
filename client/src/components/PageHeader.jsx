/** The title, short description and main action at the top of a page. Also sets the tab title. */
export function PageHeader({ title, description, children }) {
  return (
    <header className="page-header">
      <title>{`${title} | OpsLog`}</title>
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </header>
  );
}
