import { useState } from 'react';
import { SavedProject } from '../types';
import { CubeTransparentIcon, FolderIcon, TrashIcon, XMarkIcon } from './icons';

interface HeaderProps {
  savedProjects: SavedProject[];
  onLoadProject: (project: SavedProject) => void;
  onDeleteProject: (id: string) => void;
  onGoHome: () => void;
}

const Header = ({ savedProjects, onLoadProject, onDeleteProject, onGoHome }: HeaderProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="bg-gray-900/80 backdrop-blur-sm sticky top-0 z-40">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 border-b border-gray-700">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-3 hover:opacity-90 transition-opacity text-left"
          >
            <CubeTransparentIcon className="h-8 w-8 text-indigo-500" />
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Instant App Converter
            </h1>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-200 bg-gray-800 rounded-md hover:bg-gray-700 transition-colors border border-gray-700"
            >
              <FolderIcon className="w-5 h-5 text-indigo-400" />
              <span>Mes projets</span>
              {savedProjects.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-xs bg-indigo-600 text-white rounded-full">
                  {savedProjects.length}
                </span>
              )}
            </button>

            {isOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-gray-800 border border-gray-700 rounded-lg shadow-2xl p-4 z-50 animate-fade-in">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold text-white">Projets sauvegardés (local)</h4>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="text-gray-400 hover:text-white"
                    aria-label="Fermer"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                </div>

                {savedProjects.length === 0 ? (
                  <p className="text-xs text-gray-400 py-4 text-center">
                    Aucun projet sauvegardé pour l'instant. Créez ou générez une app pour la retrouver ici.
                  </p>
                ) : (
                  <ul className="space-y-2 max-h-72 overflow-y-auto">
                    {savedProjects.map((project) => (
                      <li
                        key={project.id}
                        className="flex items-center gap-3 p-2 rounded-md bg-gray-900/70 border border-gray-700 hover:border-indigo-500/60 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onLoadProject(project);
                            setIsOpen(false);
                          }}
                          className="flex items-center gap-3 flex-grow min-w-0 text-left"
                        >
                          <div
                            className="w-9 h-9 rounded-md shrink-0 flex items-center justify-center overflow-hidden text-white font-bold text-xs"
                            style={{ backgroundColor: project.themeColor }}
                          >
                            {project.appIcon ? (
                              <img src={project.appIcon} alt="" className="w-full h-full object-cover" />
                            ) : (
                              (project.appName || 'A').slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">{project.appName}</p>
                            <p className="text-xs text-gray-400 truncate">{project.url}</p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProject(project.id)}
                          className="text-gray-500 hover:text-red-400 p-1 shrink-0 transition-colors"
                          aria-label={`Supprimer ${project.appName}`}
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
