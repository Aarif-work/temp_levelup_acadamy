import { useState, createContext, useContext } from 'react';
import { motion } from 'framer-motion';

const TabsContext = createContext(null);

export function Tabs({ defaultValue, children, className = '' }) {
  const [activeTab, setActiveTab] = useState(defaultValue);

  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab }}>
      <div className={className}>{children}</div>
    </TabsContext.Provider>
  );
}

export function TabsList({ children, className = '' }) {
  return (
    <div className={`flex gap-1 p-1 bg-gray-100 rounded-xl ${className}`}>
      {children}
    </div>
  );
}

export function TabsTrigger({ value, children, className = '' }) {
  const { activeTab, setActiveTab } = useContext(TabsContext);
  const isActive = activeTab === value;

  return (
    <button
      onClick={() => setActiveTab(value)}
      className={`
        relative flex-1 px-4 py-2 text-sm font-medium rounded-lg
        transition-colors duration-200
        ${isActive ? 'text-primary' : 'text-gray-600 hover:text-gray-900'}
        ${className}
      `}
    >
      {isActive && (
        <motion.div
          layoutId="tab-indicator"
          className="absolute inset-0 bg-white rounded-lg shadow-soft"
          transition={{ type: 'spring', damping: 25, stiffness: 500 }}
        />
      )}
      <span className="relative z-10">{children}</span>
    </button>
  );
}

export function TabsContent({ value, children, className = '' }) {
  const { activeTab } = useContext(TabsContext);

  if (activeTab !== value) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// Simple tabs without context for better compatibility
export function SimpleTabs({ tabs, activeTab, onChange, className = '' }) {
  return (
    <div className={`flex gap-1 p-1 bg-gray-100 rounded-xl ${className}`}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          onClick={() => onChange(tab.value)}
          className={`
            relative flex-1 px-4 py-2 text-sm font-medium rounded-lg
            transition-colors duration-200
            ${activeTab === tab.value ? 'text-primary' : 'text-gray-600 hover:text-gray-900'}
          `}
        >
          {activeTab === tab.value && (
            <motion.div
              layoutId="tab-indicator"
              className="absolute inset-0 bg-white rounded-lg shadow-soft"
              transition={{ type: 'spring', damping: 25, stiffness: 500 }}
            />
          )}
          <span className="relative z-10">{tab.label}</span>
        </button>
      ))}
    </div>
  );
}
