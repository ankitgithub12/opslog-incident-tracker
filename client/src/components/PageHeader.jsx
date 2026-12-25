/** The title, short description and main action at the top of a page. Also sets the tab title. */
export function PageHeader({ title, badge, description, children }) {
  return (
    <header className="page-header">
      <title>{`${title} | OpsLog`}</title>
      <div>
        <div className="page-title">
          <h1>{title}</h1>
          {badge}
        </div>
        {description && <p>{description}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}
