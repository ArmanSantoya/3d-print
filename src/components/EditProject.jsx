import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { projectsApi } from '../utils/database';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../hooks/useConfig';
import MultiStepForm from './MultiStepForm';

export default function EditProject() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isSuperAdmin } = useAuth();
  const [config] = useConfig();
  const [project, setProject] = useState(null);
  const { loading, error, execute } = useAsync({ initialLoading: true });

  useEffect(() => {
    if (!user?.id) return;
    execute(async () => {
      setProject(await projectsApi.getWithDetails(id, { userId: user.id, isSuperAdmin }));
    });
  }, [id, user?.id, isSuperAdmin]);

  if (loading) return <p style={{ padding: '2rem' }}>Cargando proyecto...</p>;

  if (error || !project || project.status !== 'draft') {
    return (
      <div style={{ padding: '2rem' }}>
        <p>{error || 'Solo se pueden editar proyectos en borrador.'}</p>
        <button className="btn btn-secondary" onClick={() => navigate('/saved-projects')}>Volver a proyectos</button>
      </div>
    );
  }

  return <MultiStepForm key={project.id} config={config} editProject={project} />;
}
