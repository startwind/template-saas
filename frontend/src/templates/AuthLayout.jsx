import { Brand } from '../molecules/Brand';

export function AuthLayout({ children }) {
  return <main><section className="card"><Brand />{children}</section><footer>A foundation for your next idea.</footer></main>;
}
