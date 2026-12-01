/* eslint react/jsx-no-target-blank: ["error", {"allowReferrer": true}] -- Explicit noopener keeps opener isolated and preserves referral attribution. */
import type { ReactNode } from 'react';
import { bomberUrl, type BomberCategory } from '@/lib/bomber-cross-links.mjs';

export function BomberLink({ category = 'home', placement, children, className }: { category?: BomberCategory; placement: string; children: ReactNode; className?: string }) {
  return <a className={className} href={bomberUrl(category)} target="_blank" rel="noopener" data-cross-link="mhw-3bomber" data-cross-link-placement={placement}>{children}</a>;
}

export function BaristaAccessories({ placement, inset = false }: { placement: string; inset?: boolean }) {
  return <section className={`bomber-accessories${inset ? ' bomber-accessories-inset' : ' wrap section'}`} aria-label="Аксессуары для бариста">
    <BomberLink placement={placement} className="bomber-accessories-card">
      <div><h2>Аксессуары для бариста MHW-3BOMBER</h2><p>Темперы для подготовки кофейной таблетки, питчеры для молока и весы для контроля рецепта.</p></div>
      <span className="card-action">{placement === 'home' ? 'Подобрать аксессуары' : placement === 'about' ? 'Посмотреть коллекцию' : 'Смотреть аксессуары'} →</span>
    </BomberLink>
  </section>;
}

export function BomberContextLinks({ placement }: { placement: 'product' | 'cart' }) {
  return <p className="bomber-context">{placement === 'cart' ? <>Дополните заказ: <BomberLink category="tempers" placement={placement}>темперы для эспрессо</BomberLink>, <BomberLink category="pitchers" placement={placement}>питчеры для молока</BomberLink> и <BomberLink category="scales" placement={placement}>весы MHW-3BOMBER</BomberLink>.</> : <><BomberLink category="tempers" placement={placement}>Темперы</BomberLink>, <BomberLink category="pitchers" placement={placement}>питчеры</BomberLink> и <BomberLink category="scales" placement={placement}>весы к кофемашине</BomberLink> — MHW-3BOMBER.</>}</p>;
}
