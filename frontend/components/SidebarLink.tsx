import Link from 'next/link';

interface SidebarLinkProps {
  href: string;
  label: string;
  active?: boolean;
  disabled?: boolean;
  icon?: string;
}

export default function SidebarLink({ href, label, active = false, disabled = false, icon }: SidebarLinkProps) {
  const baseClasses = "block rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200";
  
  if (disabled) {
    return (
      <div className={`${baseClasses} text-gray-400 dark:text-gray-600 cursor-not-allowed bg-gray-50 dark:bg-gray-800/50`}>
        {icon && <span className="mr-2">{icon}</span>}
        {label}
        <span className="ml-2 text-xs bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded-full">Soon</span>
      </div>
    );
  }

  if (active) {
    return (
      <Link 
        href={href} 
        className={`${baseClasses} bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-md hover:from-blue-600 hover:to-indigo-600 transform hover:scale-105`}
      >
        {icon && <span className="mr-2">{icon}</span>}
        {label}
      </Link>
    );
  }

  return (
    <Link 
      href={href} 
      className={`${baseClasses} text-gray-700 dark:text-gray-300 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 dark:hover:from-blue-900/30 dark:hover:to-indigo-900/30 hover:text-blue-800 dark:hover:text-blue-200 hover:shadow-sm hover:border-blue-200 dark:hover:border-blue-700`}
    >
      {icon && <span className="mr-2">{icon}</span>}
      {label}
    </Link>
  );
}
