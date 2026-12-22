import { useState, type ComponentProps } from 'react';
import { Campo } from '../../../../../shared-ui/rediseno/index';

const MINIMO = 16, MAXIMO = 128;

/** Contraseña nueva con su regla a la vista: se tilda sola al cumplirse y, mientras tanto, dice cuánto falta. */
export function CampoClaveNueva(props: Omit<ComponentProps<typeof Campo>, 'password' | 'ayuda' | 'onChange'>) {
  const [largo, setLargo] = useState(0);
  const cumple = largo >= MINIMO && largo <= MAXIMO;
  return <Campo {...props} password autoComplete="new-password" onChange={event => setLargo([...event.target.value].length)}
    ayuda={<span className="fmr-regla" data-ok={cumple || undefined}>Entre {MINIMO} y {MAXIMO} caracteres.{' '}
      {largo > 0 && largo < MINIMO ? `Te faltan ${MINIMO - largo}.` : largo > MAXIMO ? `Te sobran ${largo - MAXIMO}.` : 'Podés usar espacios y cualquier idioma.'}</span>} />;
}
