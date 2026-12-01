import { LogOut, Scissors } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BarberLayout } from '../components/layout/BarberLayout';
import { Button, Card } from '../components/ui';
import { useAuth } from '../context/AuthContext';

export function BarberDashboardPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/staff/login');
  };

  return (
    <BarberLayout>
      <div className="mx-auto flex max-w-lg py-12 sm:py-16">
        <Card padding="lg" className="w-full text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-secondary">
            <Scissors className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-[-0.025em] text-primary">
            Кабинет мастера в разработке
          </h1>
          <div className="mt-6 flex justify-center">
            <Button variant="secondary" onClick={handleLogout}>
              <span className="inline-flex items-center gap-1.5">
                <LogOut className="h-4 w-4" />
                Выйти
              </span>
            </Button>
          </div>
        </Card>
      </div>
    </BarberLayout>
  );
}
