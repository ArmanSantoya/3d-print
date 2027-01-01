import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Step1TrayCount from './Step1TrayCount';
import Step2TrayInputs from './Step2TrayInputs';
import Step3Summary from './Step3Summary';
import { useAuth } from '../context/AuthContext';
import { useQuoteForm } from '../hooks/useQuoteForm';
import { formFromProject, configForEdit } from '../utils/editProject';
import '../styles/multistepform.css';

export default function MultiStepForm({ config: currentConfig, editProject }) {
  const [useCurrentPrices, setUseCurrentPrices] = useState(false);
  const [initial] = useState(() => (editProject ? formFromProject(editProject) : undefined));
  const config = editProject ? configForEdit(editProject, currentConfig, useCurrentPrices) : currentConfig;
  const { user, logout, getUserName } = useAuth();
  const navigate = useNavigate();
  const {
    step, exiting,
    trayCount, trayData, projectName,
    quoteOptions, updateQuoteOption,
    goToStep,
    setTrayCount, setProjectName, addTray, removeTray,
    updateTray, updateTrayTime, resetTrays,
    resetAndCreateNew,
  } = useQuoteForm(initial);

  return (
    <div className="multistep-form">
      <div className="form-container">
        <div className="step-wrapper">
          <div className={`step-container ${step === 1 ? (exiting ? 'exiting' : 'active') : ''}`}>
            <Step1TrayCount
              trayCount={trayCount}
              setTrayCount={setTrayCount}
              projectName={projectName}
              setProjectName={setProjectName}
              isEditing={!!editProject}
              nextStep={() => goToStep(2)}
            />
          </div>

          <div className={`step-container ${step === 2 ? (exiting ? 'exiting' : 'active') : ''}`}>
            <Step2TrayInputs
              trayData={trayData}
              updateTray={updateTray}
              updateTrayTime={updateTrayTime}
              resetTrays={resetTrays}
              addTray={addTray}
              removeTray={removeTray}
              isEditing={!!editProject}
              nextStep={() => goToStep(3)}
              prevStep={() => goToStep(1)}
              config={config}
            />
          </div>

          <div className={`step-container final-step ${step === 3 ? (exiting ? 'exiting' : 'active') : ''}`}>
            <Step3Summary
              trayData={trayData}
              config={config}
              projectName={projectName}
              quoteOptions={quoteOptions}
              updateQuoteOption={updateQuoteOption}
              prevStep={() => goToStep(2)}
              resetAndCreateNew={resetAndCreateNew}
              editProject={editProject}
              useCurrentPrices={useCurrentPrices}
              setUseCurrentPrices={setUseCurrentPrices}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
