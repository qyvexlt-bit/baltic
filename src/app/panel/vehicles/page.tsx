import Link from 'next/link';
import { getPanel } from '@/lib/panel';
import { TuneButton } from '@/components/TuneButton';
import { TUNE_PRICE, vehicleImages } from '@/lib/shop';
import { VehicleCard } from '@/components/VehicleCard';

export default async function Vehicles() {
  const { active } = await getPanel();
  if (!active) return null;
  const vs = active!.vehicles;
  const images = await vehicleImages();
  const garage = vs.filter((v) => v.state === 'garage').length;
  const out = vs.filter((v) => v.state !== 'garage').length;
  return (
    <>
      <div className="card pad2 vhead">
        <div>
          <h2>{vs.length} transporto priemonės</h2>
          <div className="badges"><span className="badge">Garaže <b>{garage}</b></span><span className="badge">Išvažiavę <b>{out}</b></span><span className="badge">Iš viso <b>{vs.length}</b></span></div>
        </div>
        <Link href="/panel/shop" className="btn btn-ghost">Pirkti naują</Link>
      </div>
      {vs.length === 0 ? <div className="card empty"><h3>Transporto neturi</h3><p className="muted">Nusipirk pirmą automobilį parduotuvėje.</p></div> : (
        <div className="vgrid wide">{vs.map((v) => (
          <div key={v.plate}>
            <VehicleCard v={v} image={images.get(v.hash)} />
            <TuneButton plate={v.plate} price={TUNE_PRICE} stored={v.state === 'garage'} />
          </div>
        ))}</div>
      )}
    </>
  );
}
