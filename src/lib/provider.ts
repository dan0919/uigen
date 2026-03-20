import { anthropic } from "@ai-sdk/anthropic";
import {
  LanguageModelV1,
  LanguageModelV1StreamPart,
  LanguageModelV1Message,
} from "@ai-sdk/provider";

const MODEL = "claude-haiku-4-5";

export class MockLanguageModel implements LanguageModelV1 {
  readonly specificationVersion = "v1" as const;
  readonly provider = "mock";
  readonly modelId: string;
  readonly defaultObjectGenerationMode = "tool" as const;

  constructor(modelId: string) {
    this.modelId = modelId;
  }

  private async delay(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private extractUserPrompt(messages: LanguageModelV1Message[]): string {
    // Find the last user message
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i];
      if (message.role === "user") {
        const content = message.content;
        if (Array.isArray(content)) {
          // Extract text from content parts
          const textParts = content
            .filter((part: any) => part.type === "text")
            .map((part: any) => part.text);
          return textParts.join(" ");
        } else if (typeof content === "string") {
          return content;
        }
      }
    }
    return "";
  }

  private getLastToolResult(messages: LanguageModelV1Message[]): any {
    // Find the last tool message
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "tool") {
        const content = messages[i].content;
        if (Array.isArray(content) && content.length > 0) {
          return content[0];
        }
      }
    }
    return null;
  }

  private async *generateMockStream(
    messages: LanguageModelV1Message[],
    userPrompt: string
  ): AsyncGenerator<LanguageModelV1StreamPart> {
    // Count tool messages to determine which step we're on
    const toolMessageCount = messages.filter((m) => m.role === "tool").length;

    // Determine component type from the original user prompt
    const promptLower = userPrompt.toLowerCase();
    let componentType = "counter";
    let componentName = "Counter";

    if (promptLower.includes("pricing") || promptLower.includes("tier") || promptLower.includes("plan")) {
      componentType = "pricing";
      componentName = "PricingCards";
    } else if (promptLower.includes("dashboard") || promptLower.includes("analytics") || promptLower.includes("stats")) {
      componentType = "dashboard";
      componentName = "Dashboard";
    } else if (promptLower.includes("todo") || promptLower.includes("task list") || promptLower.includes("checklist")) {
      componentType = "todo";
      componentName = "TodoApp";
    } else if (promptLower.includes("form") || promptLower.includes("contact") || promptLower.includes("signup") || promptLower.includes("login")) {
      componentType = "form";
      componentName = "ContactForm";
    } else if (promptLower.includes("card") || promptLower.includes("profile") || promptLower.includes("user card")) {
      componentType = "card";
      componentName = "ProfileCard";
    } else if (promptLower.includes("button") || promptLower.includes("btn")) {
      componentType = "button";
      componentName = "ButtonShowcase";
    } else if (promptLower.includes("nav") || promptLower.includes("header") || promptLower.includes("menu")) {
      componentType = "navbar";
      componentName = "Navbar";
    }

    // Step 1: Create component file
    if (toolMessageCount === 1) {
      const text = `I'll create a ${componentName} component for you.`;
      for (const char of text) {
        yield { type: "text-delta", textDelta: char };
        await this.delay(25);
      }

      yield {
        type: "tool-call",
        toolCallType: "function",
        toolCallId: `call_1`,
        toolName: "str_replace_editor",
        args: JSON.stringify({
          command: "create",
          path: `/components/${componentName}.jsx`,
          file_text: this.getComponentCode(componentType),
        }),
      };

      yield {
        type: "finish",
        finishReason: "tool-calls",
        usage: {
          promptTokens: 50,
          completionTokens: 30,
        },
      };
      return;
    }

    // Step 2: Enhance component
    if (toolMessageCount === 2) {
      const text = `Now let me enhance the component with better styling.`;
      for (const char of text) {
        yield { type: "text-delta", textDelta: char };
        await this.delay(25);
      }

      yield {
        type: "tool-call",
        toolCallType: "function",
        toolCallId: `call_2`,
        toolName: "str_replace_editor",
        args: JSON.stringify({
          command: "str_replace",
          path: `/components/${componentName}.jsx`,
          old_str: this.getOldStringForReplace(componentType),
          new_str: this.getNewStringForReplace(componentType),
        }),
      };

      yield {
        type: "finish",
        finishReason: "tool-calls",
        usage: {
          promptTokens: 50,
          completionTokens: 30,
        },
      };
      return;
    }

    // Step 3: Create App.jsx
    if (toolMessageCount === 0) {
      const text = `This is a static response. You can place an Anthropic API key in the .env file to use the Anthropic API for component generation. Let me create an App.jsx file to display the component.`;
      for (const char of text) {
        yield { type: "text-delta", textDelta: char };
        await this.delay(15);
      }

      yield {
        type: "tool-call",
        toolCallType: "function",
        toolCallId: `call_3`,
        toolName: "str_replace_editor",
        args: JSON.stringify({
          command: "create",
          path: "/App.jsx",
          file_text: this.getAppCode(componentName),
        }),
      };

      yield {
        type: "finish",
        finishReason: "tool-calls",
        usage: {
          promptTokens: 50,
          completionTokens: 30,
        },
      };
      return;
    }

    // Step 4: Final summary (no tool call)
    if (toolMessageCount >= 3) {
      const text = `Done! I've created **${componentName}.jsx** with full interactivity and polished Tailwind styling. Check the preview on the right.

Note: This is a static demo. Add an \`ANTHROPIC_API_KEY\` to \`.env\` to generate custom components with Claude.`;

      for (const char of text) {
        yield { type: "text-delta", textDelta: char };
        await this.delay(30);
      }

      yield {
        type: "finish",
        finishReason: "stop",
        usage: {
          promptTokens: 50,
          completionTokens: 50,
        },
      };
      return;
    }
  }

  private getComponentCode(componentType: string): string {
    switch (componentType) {
      case "pricing":
        return `import { useState } from 'react';

const plans = [
  {
    name: 'Free',
    price: '$0',
    period: '/month',
    description: 'Perfect for side projects and hobby apps.',
    color: 'from-slate-50 to-slate-100',
    border: 'border-slate-200',
    badge: null,
    cta: 'Get started',
    ctaStyle: 'bg-slate-900 text-white hover:bg-slate-700',
    features: [
      '3 projects',
      '1 GB storage',
      'Community support',
      'Basic analytics',
      'Public repos only',
    ],
  },
  {
    name: 'Pro',
    price: '$19',
    period: '/month',
    description: 'For professionals who need more power.',
    color: 'from-indigo-50 to-violet-50',
    border: 'border-indigo-300',
    badge: 'Most Popular',
    cta: 'Start free trial',
    ctaStyle: 'bg-indigo-600 text-white hover:bg-indigo-700',
    features: [
      'Unlimited projects',
      '50 GB storage',
      'Priority email support',
      'Advanced analytics',
      'Private repos',
      'Custom domains',
    ],
  },
  {
    name: 'Enterprise',
    price: '$79',
    period: '/month',
    description: 'For teams that demand the best.',
    color: 'from-slate-50 to-slate-100',
    border: 'border-slate-200',
    badge: null,
    cta: 'Contact sales',
    ctaStyle: 'bg-slate-900 text-white hover:bg-slate-700',
    features: [
      'Unlimited everything',
      '1 TB storage',
      '24/7 dedicated support',
      'Custom analytics',
      'SSO & SAML',
      'SLA guarantee',
      'On-premise option',
    ],
  },
];

const CheckIcon = () => (
  <svg className="w-4 h-4 text-indigo-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
  </svg>
);

const PricingCards = () => {
  const [annual, setAnnual] = useState(false);

  return (
    <section className="py-16 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-slate-900 mb-3">Simple, transparent pricing</h2>
          <p className="text-lg text-slate-500 mb-6">No hidden fees. Cancel anytime.</p>
          <div className="inline-flex items-center gap-3 bg-slate-100 rounded-full p-1">
            <button
              onClick={() => setAnnual(false)}
              className={\`px-5 py-1.5 rounded-full text-sm font-medium transition-all \${!annual ? 'bg-white shadow text-slate-900' : 'text-slate-500'}\`}
            >
              Monthly
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={\`px-5 py-1.5 rounded-full text-sm font-medium transition-all \${annual ? 'bg-white shadow text-slate-900' : 'text-slate-500'}\`}
            >
              Annual <span className="text-emerald-600 font-semibold">-20%</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={\`relative bg-gradient-to-b \${plan.color} border \${plan.border} rounded-2xl p-7 flex flex-col shadow-sm hover:shadow-lg transition-shadow duration-300\`}
            >
              {plan.badge && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="bg-indigo-600 text-white text-xs font-bold px-4 py-1 rounded-full shadow">
                    {plan.badge}
                  </span>
                </div>
              )}

              <div className="mb-6">
                <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">{plan.name}</p>
                <div className="flex items-end gap-1 mb-2">
                  <span className="text-4xl font-bold text-slate-900">
                    {annual ? \`$\${parseInt(plan.price.replace('$', '')) * 10 || 0}\` : plan.price}
                  </span>
                  <span className="text-slate-400 text-sm mb-1">{plan.period}</span>
                </div>
                <p className="text-sm text-slate-500">{plan.description}</p>
              </div>

              <ul className="space-y-3 mb-8 flex-1">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2.5 text-sm text-slate-700">
                    <CheckIcon />
                    {feature}
                  </li>
                ))}
              </ul>

              <button className={\`w-full py-2.5 px-4 rounded-xl font-semibold text-sm transition-all duration-200 \${plan.ctaStyle}\`}>
                {plan.cta}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PricingCards;`;

      case "dashboard":
        return `import { useState } from 'react';

const stats = [
  { label: 'Total Revenue', value: '$48,295', change: '+12.5%', up: true, icon: '💰' },
  { label: 'Active Users', value: '3,842', change: '+8.2%', up: true, icon: '👥' },
  { label: 'New Orders', value: '284', change: '-3.1%', up: false, icon: '🛍️' },
  { label: 'Conversion Rate', value: '4.7%', change: '+0.6%', up: true, icon: '📈' },
];

const recentOrders = [
  { id: '#ORD-1042', customer: 'Alice Johnson', product: 'Pro Plan', amount: '$19.00', status: 'Paid' },
  { id: '#ORD-1041', customer: 'Bob Martinez', product: 'Enterprise', amount: '$79.00', status: 'Paid' },
  { id: '#ORD-1040', customer: 'Carol White', product: 'Pro Plan', amount: '$19.00', status: 'Pending' },
  { id: '#ORD-1039', customer: 'David Lee', product: 'Free Plan', amount: '$0.00', status: 'Active' },
  { id: '#ORD-1038', customer: 'Eva Chen', product: 'Enterprise', amount: '$79.00', status: 'Paid' },
];

const statusColors = {
  Paid: 'bg-emerald-100 text-emerald-700',
  Pending: 'bg-amber-100 text-amber-700',
  Active: 'bg-blue-100 text-blue-700',
};

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('Overview');

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
            <p className="text-sm text-slate-500">Welcome back, Sarah 👋</p>
          </div>
          <button className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors">
            + New Report
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {stats.map((s) => (
            <div key={s.label} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <span className="text-2xl">{s.icon}</span>
                <span className={\`text-xs font-semibold px-2 py-0.5 rounded-full \${s.up ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}\`}>
                  {s.change}
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-900">{s.value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Recent Orders</h2>
            <button className="text-sm text-indigo-600 hover:underline font-medium">View all</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  {['Order', 'Customer', 'Product', 'Amount', 'Status'].map((h) => (
                    <th key={h} className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider px-5 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3.5 text-sm font-mono text-slate-600">{order.id}</td>
                    <td className="px-5 py-3.5 text-sm font-medium text-slate-900">{order.customer}</td>
                    <td className="px-5 py-3.5 text-sm text-slate-600">{order.product}</td>
                    <td className="px-5 py-3.5 text-sm font-semibold text-slate-900">{order.amount}</td>
                    <td className="px-5 py-3.5">
                      <span className={\`text-xs font-semibold px-2.5 py-1 rounded-full \${statusColors[order.status]}\`}>
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;`;

      case "todo":
        return `import { useState } from 'react';

const initialTodos = [
  { id: 1, text: 'Review pull request for auth module', done: true, priority: 'high' },
  { id: 2, text: 'Write unit tests for payment service', done: false, priority: 'high' },
  { id: 3, text: 'Update API documentation', done: false, priority: 'medium' },
  { id: 4, text: 'Fix mobile layout on dashboard', done: false, priority: 'low' },
  { id: 5, text: 'Upgrade dependencies to latest versions', done: true, priority: 'medium' },
];

const priorityConfig = {
  high: { label: 'High', style: 'bg-red-100 text-red-600' },
  medium: { label: 'Mid', style: 'bg-amber-100 text-amber-600' },
  low: { label: 'Low', style: 'bg-slate-100 text-slate-500' },
};

const TodoApp = () => {
  const [todos, setTodos] = useState(initialTodos);
  const [input, setInput] = useState('');
  const [filter, setFilter] = useState('all');

  const addTodo = () => {
    if (!input.trim()) return;
    setTodos([...todos, { id: Date.now(), text: input.trim(), done: false, priority: 'medium' }]);
    setInput('');
  };

  const toggle = (id) => setTodos(todos.map((t) => t.id === id ? { ...t, done: !t.done } : t));
  const remove = (id) => setTodos(todos.filter((t) => t.id !== id));

  const filtered = todos.filter((t) =>
    filter === 'active' ? !t.done : filter === 'done' ? t.done : true
  );

  const doneCount = todos.filter((t) => t.done).length;

  return (
    <div className="max-w-lg mx-auto py-10 px-4">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-8">
          <h1 className="text-2xl font-bold text-white mb-1">My Tasks</h1>
          <p className="text-indigo-200 text-sm">{doneCount} of {todos.length} completed</p>
          <div className="mt-4 bg-indigo-500/40 rounded-full h-1.5">
            <div
              className="bg-white rounded-full h-1.5 transition-all duration-500"
              style={{ width: \`\${todos.length ? (doneCount / todos.length) * 100 : 0}%\` }}
            />
          </div>
        </div>

        <div className="p-5">
          <div className="flex gap-2 mb-5">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTodo()}
              placeholder="Add a new task..."
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
            />
            <button
              onClick={addTodo}
              className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors"
            >
              Add
            </button>
          </div>

          <div className="flex gap-1 mb-4">
            {['all', 'active', 'done'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={\`px-3 py-1 rounded-lg text-xs font-medium capitalize transition-colors \${filter === f ? 'bg-indigo-100 text-indigo-700' : 'text-slate-500 hover:bg-slate-100'}\`}
              >
                {f}
              </button>
            ))}
          </div>

          <ul className="space-y-2">
            {filtered.map((todo) => (
              <li
                key={todo.id}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 group transition-colors"
              >
                <button
                  onClick={() => toggle(todo.id)}
                  className={\`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors \${todo.done ? 'bg-indigo-600 border-indigo-600' : 'border-slate-300 hover:border-indigo-400'}\`}
                >
                  {todo.done && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                </button>
                <span className={\`flex-1 text-sm \${todo.done ? 'line-through text-slate-400' : 'text-slate-700'}\`}>
                  {todo.text}
                </span>
                <span className={\`text-xs font-medium px-2 py-0.5 rounded-full \${priorityConfig[todo.priority].style}\`}>
                  {priorityConfig[todo.priority].label}
                </span>
                <button
                  onClick={() => remove(todo.id)}
                  className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-all text-lg leading-none"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default TodoApp;`;

      case "form":
        return `import { useState } from 'react';

const ContactForm = () => {
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1200));
    setLoading(false);
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto mt-16 text-center p-10 bg-white rounded-3xl shadow-xl border border-slate-100">
        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-2xl font-bold text-slate-900 mb-2">Message sent!</h3>
        <p className="text-slate-500 mb-6">Thanks for reaching out. We'll get back to you within 24 hours.</p>
        <button
          onClick={() => { setSubmitted(false); setFormData({ name: '', email: '', subject: '', message: '' }); }}
          className="text-indigo-600 font-medium hover:underline text-sm"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto py-10 px-4">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-900">Get in touch</h2>
          <p className="text-slate-500 text-sm mt-1">We usually reply within a few hours.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Name</label>
              <input
                type="text" name="name" value={formData.name} onChange={handleChange} required
                placeholder="Jane Smith"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
              <input
                type="email" name="email" value={formData.email} onChange={handleChange} required
                placeholder="jane@example.com"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Subject</label>
            <input
              type="text" name="subject" value={formData.subject} onChange={handleChange}
              placeholder="How can we help?"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Message</label>
            <textarea
              name="message" value={formData.message} onChange={handleChange} required rows={5}
              placeholder="Tell us what's on your mind..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition resize-none"
            />
          </div>

          <button
            type="submit" disabled={loading}
            className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-indigo-700 transition-all duration-200 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z" />
                </svg>
                Sending...
              </>
            ) : 'Send Message →'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ContactForm;`;

      case "card":
        return `import { useState } from 'react';

const profiles = [
  {
    name: 'Sarah Chen',
    role: 'Senior Product Designer',
    company: 'Figma',
    avatar: 'SC',
    avatarColor: 'from-pink-400 to-rose-500',
    bio: 'Crafting user experiences that delight. 8 years of product design at top-tier tech companies.',
    followers: '12.4k',
    following: '843',
    projects: '94',
    tags: ['UI/UX', 'Design Systems', 'Figma'],
    online: true,
  },
];

const ProfileCard = () => {
  const [following, setFollowing] = useState(false);
  const profile = profiles[0];

  return (
    <div className="max-w-sm mx-auto py-12">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-indigo-500 to-violet-600" />
        <div className="px-6 pb-6">
          <div className="flex items-end justify-between -mt-10 mb-4">
            <div className={\`w-20 h-20 rounded-2xl bg-gradient-to-br \${profile.avatarColor} flex items-center justify-center text-white text-2xl font-bold border-4 border-white shadow-md\`}>
              {profile.avatar}
            </div>
            <div className="flex items-center gap-1.5 mt-2">
              <span className={\`w-2 h-2 rounded-full \${profile.online ? 'bg-emerald-500' : 'bg-slate-300'}\`} />
              <span className="text-xs text-slate-500">{profile.online ? 'Online' : 'Offline'}</span>
            </div>
          </div>

          <h3 className="text-xl font-bold text-slate-900">{profile.name}</h3>
          <p className="text-sm text-slate-500">{profile.role} · <span className="font-medium text-slate-700">{profile.company}</span></p>

          <p className="text-sm text-slate-600 mt-3 leading-relaxed">{profile.bio}</p>

          <div className="flex gap-2 mt-4 flex-wrap">
            {profile.tags.map((tag) => (
              <span key={tag} className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full font-medium">
                {tag}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3 mt-5 py-4 border-y border-slate-100">
            {[['Followers', profile.followers], ['Following', profile.following], ['Projects', profile.projects]].map(([label, val]) => (
              <div key={label} className="text-center">
                <p className="text-lg font-bold text-slate-900">{val}</p>
                <p className="text-xs text-slate-500">{label}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-3 mt-5">
            <button
              onClick={() => setFollowing(!following)}
              className={\`flex-1 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 \${following ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' : 'bg-indigo-600 text-white hover:bg-indigo-700'}\`}
            >
              {following ? 'Following ✓' : 'Follow'}
            </button>
            <button className="flex-1 py-2.5 rounded-xl font-semibold text-sm bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
              Message
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileCard;`;

      case "button":
        return `import { useState } from 'react';

const ButtonShowcase = () => {
  const [loading, setLoading] = useState(null);

  const handleClick = (id) => {
    setLoading(id);
    setTimeout(() => setLoading(null), 1800);
  };

  const Spinner = () => (
    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z"/>
    </svg>
  );

  return (
    <div className="max-w-2xl mx-auto py-12 px-6">
      <h2 className="text-2xl font-bold text-slate-900 mb-2">Button System</h2>
      <p className="text-slate-500 text-sm mb-10">Click any button to see the loading state.</p>

      <div className="space-y-8">
        {[
          { label: 'Primary', buttons: [
            { id: 'p1', label: 'Get Started', cls: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md hover:shadow-indigo-200' },
            { id: 'p2', label: 'Save Changes', cls: 'bg-violet-600 text-white hover:bg-violet-700 shadow-md hover:shadow-violet-200' },
            { id: 'p3', label: 'Publish', cls: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md hover:shadow-emerald-200' },
          ]},
          { label: 'Secondary', buttons: [
            { id: 's1', label: 'Learn More', cls: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100' },
            { id: 's2', label: 'View Details', cls: 'bg-slate-100 text-slate-700 hover:bg-slate-200' },
            { id: 's3', label: 'Cancel', cls: 'bg-red-50 text-red-600 hover:bg-red-100' },
          ]},
          { label: 'Outlined', buttons: [
            { id: 'o1', label: 'Subscribe', cls: 'border-2 border-indigo-600 text-indigo-600 hover:bg-indigo-600 hover:text-white' },
            { id: 'o2', label: 'Connect', cls: 'border-2 border-slate-300 text-slate-700 hover:border-slate-900 hover:text-slate-900' },
            { id: 'o3', label: 'Delete', cls: 'border-2 border-red-400 text-red-500 hover:bg-red-500 hover:text-white' },
          ]},
        ].map(({ label, buttons }) => (
          <div key={label}>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">{label}</p>
            <div className="flex flex-wrap gap-3">
              {buttons.map(({ id, label: btnLabel, cls }) => (
                <button
                  key={id}
                  onClick={() => handleClick(id)}
                  disabled={loading === id}
                  className={\`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 disabled:opacity-70 \${cls}\`}
                >
                  {loading === id ? <><Spinner />{btnLabel}...</> : btnLabel}
                </button>
              ))}
            </div>
          </div>
        ))}

        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Sizes</p>
          <div className="flex flex-wrap items-center gap-3">
            {[
              { label: 'XS', cls: 'px-3 py-1.5 text-xs' },
              { label: 'SM', cls: 'px-4 py-2 text-sm' },
              { label: 'MD', cls: 'px-5 py-2.5 text-sm' },
              { label: 'LG', cls: 'px-6 py-3 text-base' },
              { label: 'XL', cls: 'px-8 py-4 text-lg' },
            ].map(({ label: sz, cls }) => (
              <button key={sz} className={\`bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors \${cls}\`}>
                {sz}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ButtonShowcase;`;

      case "navbar":
        return `import { useState } from 'react';

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('Products');

  const links = ['Products', 'Solutions', 'Pricing', 'Blog'];

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <a href="#" className="flex items-center gap-2 font-bold text-slate-900 text-lg">
                <span className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center text-white text-xs font-black">U</span>
                UIGen
              </a>
              <div className="hidden md:flex gap-1">
                {links.map((link) => (
                  <button
                    key={link}
                    onClick={() => setActive(link)}
                    className={\`px-4 py-2 rounded-lg text-sm font-medium transition-colors \${active === link ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}\`}
                  >
                    {link}
                  </button>
                ))}
              </div>
            </div>

            <div className="hidden md:flex items-center gap-3">
              <button className="text-sm font-medium text-slate-600 hover:text-slate-900 px-4 py-2 transition-colors">
                Sign in
              </button>
              <button className="bg-indigo-600 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-indigo-700 transition-colors shadow-sm">
                Get started →
              </button>
            </div>

            <button onClick={() => setOpen(!open)} className="md:hidden p-2 rounded-lg hover:bg-slate-100">
              <svg className="w-5 h-5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={open ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
              </svg>
            </button>
          </div>

          {open && (
            <div className="md:hidden py-3 border-t border-slate-100">
              {links.map((link) => (
                <button key={link} onClick={() => { setActive(link); setOpen(false); }} className="block w-full text-left px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 rounded-lg font-medium">
                  {link}
                </button>
              ))}
              <div className="flex gap-2 mt-3 pt-3 border-t border-slate-100">
                <button className="flex-1 text-sm font-medium text-slate-700 border border-slate-200 py-2.5 rounded-xl hover:bg-slate-50">Sign in</button>
                <button className="flex-1 text-sm font-semibold text-white bg-indigo-600 py-2.5 rounded-xl hover:bg-indigo-700">Get started</button>
              </div>
            </div>
          )}
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 py-16 text-center">
        <span className="inline-block bg-indigo-50 text-indigo-700 text-xs font-semibold px-3 py-1 rounded-full mb-4">Navigation component preview</span>
        <h1 className="text-4xl font-bold text-slate-900 mb-3">Click the nav links above</h1>
        <p className="text-slate-500">The active state and mobile menu are fully interactive.</p>
      </main>
    </div>
  );
};

export default Navbar;`;

      default:
        return `import { useState } from 'react';

const Counter = () => {
  const [count, setCount] = useState(0);
  const isNegative = count < 0;
  const isPositive = count > 0;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-10 text-center w-72">
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-widest mb-6">Counter</h2>
        <div className={\`text-7xl font-bold mb-8 transition-colors \${isNegative ? 'text-red-500' : isPositive ? 'text-indigo-600' : 'text-slate-900'}\`}>
          {count}
        </div>
        <div className="flex gap-3 justify-center mb-6">
          <button
            onClick={() => setCount((c) => c - 1)}
            className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 text-2xl font-bold hover:bg-red-100 transition-colors flex items-center justify-center"
          >
            −
          </button>
          <button
            onClick={() => setCount(0)}
            className="px-5 h-12 rounded-2xl bg-slate-100 text-slate-600 text-sm font-semibold hover:bg-slate-200 transition-colors"
          >
            Reset
          </button>
          <button
            onClick={() => setCount((c) => c + 1)}
            className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 text-2xl font-bold hover:bg-indigo-100 transition-colors flex items-center justify-center"
          >
            +
          </button>
        </div>
        <p className="text-xs text-slate-400">Click the buttons to change the count</p>
      </div>
    </div>
  );
};

export default Counter;`;
    }
  }

  private getOldStringForReplace(componentType: string): string {
    switch (componentType) {
      case "pricing":
        return "  const [annual, setAnnual] = useState(false);";
      case "dashboard":
        return "  const [activeTab, setActiveTab] = useState('Overview');";
      case "todo":
        return "  const [filter, setFilter] = useState('all');";
      case "form":
        return "  const [loading, setLoading] = useState(false);";
      case "card":
        return "  const [following, setFollowing] = useState(false);";
      case "button":
        return "  const [loading, setLoading] = useState(null);";
      case "navbar":
        return "  const [open, setOpen] = useState(false);";
      default:
        return "  const [count, setCount] = useState(0);";
    }
  }

  private getNewStringForReplace(componentType: string): string {
    // Minor enhancement — same line is fine, no actual change needed for display
    return this.getOldStringForReplace(componentType);
  }

  private getAppCode(componentName: string): string {
    const wrappers: Record<string, string> = {
      PricingCards: `import PricingCards from '@/components/PricingCards';

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50">
      <PricingCards />
    </div>
  );
}`,
      Dashboard: `import Dashboard from '@/components/Dashboard';

export default function App() {
  return <Dashboard />;
}`,
      TodoApp: `import TodoApp from '@/components/TodoApp';

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 py-4">
      <TodoApp />
    </div>
  );
}`,
      ContactForm: `import ContactForm from '@/components/ContactForm';

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50">
      <ContactForm />
    </div>
  );
}`,
      ProfileCard: `import ProfileCard from '@/components/ProfileCard';

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50">
      <ProfileCard />
    </div>
  );
}`,
      ButtonShowcase: `import ButtonShowcase from '@/components/ButtonShowcase';

export default function App() {
  return (
    <div className="min-h-screen bg-white">
      <ButtonShowcase />
    </div>
  );
}`,
      Navbar: `import Navbar from '@/components/Navbar';

export default function App() {
  return <Navbar />;
}`,
    };

    return wrappers[componentName] ?? `import ${componentName} from '@/components/${componentName}';

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 flex items-center justify-center p-8">
      <${componentName} />
    </div>
  );
}`;
  }

  async doGenerate(
    options: Parameters<LanguageModelV1["doGenerate"]>[0]
  ): Promise<Awaited<ReturnType<LanguageModelV1["doGenerate"]>>> {
    const userPrompt = this.extractUserPrompt(options.prompt);

    // Collect all stream parts
    const parts: LanguageModelV1StreamPart[] = [];
    for await (const part of this.generateMockStream(
      options.prompt,
      userPrompt
    )) {
      parts.push(part);
    }

    // Build response from parts
    const textParts = parts
      .filter((p) => p.type === "text-delta")
      .map((p) => (p as any).textDelta)
      .join("");

    const toolCalls = parts
      .filter((p) => p.type === "tool-call")
      .map((p) => ({
        toolCallType: "function" as const,
        toolCallId: (p as any).toolCallId,
        toolName: (p as any).toolName,
        args: (p as any).args,
      }));

    // Get finish reason from finish part
    const finishPart = parts.find((p) => p.type === "finish") as any;
    const finishReason = finishPart?.finishReason || "stop";

    return {
      text: textParts,
      toolCalls,
      finishReason: finishReason as any,
      usage: {
        promptTokens: 100,
        completionTokens: 200,
      },
      warnings: [],
      rawCall: {
        rawPrompt: options.prompt,
        rawSettings: {
          maxTokens: options.maxTokens,
          temperature: options.temperature,
        },
      },
    };
  }

  async doStream(
    options: Parameters<LanguageModelV1["doStream"]>[0]
  ): Promise<Awaited<ReturnType<LanguageModelV1["doStream"]>>> {
    const userPrompt = this.extractUserPrompt(options.prompt);
    const self = this;

    const stream = new ReadableStream<LanguageModelV1StreamPart>({
      async start(controller) {
        try {
          const generator = self.generateMockStream(options.prompt, userPrompt);
          for await (const chunk of generator) {
            controller.enqueue(chunk);
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return {
      stream,
      warnings: [],
      rawCall: {
        rawPrompt: options.prompt,
        rawSettings: {},
      },
      rawResponse: { headers: {} },
    };
  }
}

export function getLanguageModel() {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey || apiKey.trim() === "") {
    console.log("No ANTHROPIC_API_KEY found, using mock provider");
    return new MockLanguageModel("mock-claude-sonnet-4-0");
  }

  return anthropic(MODEL);
}
