import React, { useState } from 'react';
import { PRECISIÓN_IA_PLANS, STORAGE_PLANS } from '../constants/plans';

interface PricingProps {
  onPlanSelected: (planData: any) => void;
  onBack: () => void;
}

export const Pricing: React.FC<PricingProps> = ({ onPlanSelected, onBack }) => {
  const [ia, setIa] = useState(0);
  const [storage, setStorage] = useState(0);
  const total = PRECISIÓN_IA_PLANS[ia].price + STORAGE_PLANS[storage].price;

  return (
    <div className="relative z-10 max-w-3xl mx-auto p-6 text-white">
      <button onClick={onBack} className="text-sm text-neutral-400 mb-6">Volver</button>
      <h1 className="text-3xl font-black mb-6">Elige tu plan</h1>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <p className="text-[10px] font-black uppercase tracking-[4px] text-neutral-500">Precisión IA</p>
          {PRECISIÓN_IA_PLANS.map((plan, idx) => (
            <button
              key={plan.name}
              onClick={() => setIa(idx)}
              className={`w-full text-left p-4 rounded-2xl border ${ia === idx ? 'border-[#e7c90a] bg-[#e7c90a] text-black' : 'border-white/10 bg-white/5'}`}
            >
              <div className="flex justify-between font-black">
                <span>{plan.name}</span>
                <span>S/. {plan.price}</span>
              </div>
            </button>
          ))}
        </div>
        <div className="space-y-2">
          <p className="text-[10px] font-black uppercase tracking-[4px] text-neutral-500">Almacenamiento</p>
          {STORAGE_PLANS.map((plan, idx) => (
            <button
              key={plan.name}
              onClick={() => setStorage(idx)}
              className={`w-full text-left p-4 rounded-2xl border ${storage === idx ? 'border-[#e7c90a] bg-white/10' : 'border-white/10 bg-white/5'}`}
            >
              <div className="flex justify-between font-black">
                <span>{plan.name}</span>
                <span>S/. {plan.price}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
      <button
        onClick={() =>
          onPlanSelected({
            ia_plan: PRECISIÓN_IA_PLANS[ia].name,
            plan_type: STORAGE_PLANS[storage].name,
            storage_limit_mb: 1024,
            message_limit: 10000,
            user_limit: 5,
          })
        }
        className="mt-8 w-full rounded-2xl bg-[#e7c90a] text-black font-black py-4"
      >
        Continuar · S/. {total}
      </button>
    </div>
  );
};
