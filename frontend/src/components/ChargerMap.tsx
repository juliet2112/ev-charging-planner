import {CircleMarker, MapContainer, TileLayer} from 'react-leaflet';
import 'leaflet/dist/leaflet.css'

type Props = {
        chargers: {id: number, latitude: number, longitude:number }[]
        onSelectCharger: (id: number) => void
}

const position: [number, number] = [51.505, -0.09];
export default function ChargerMap({chargers, onSelectCharger}: Props){
return(
    <MapContainer center={position} zoom={13} style={{ height: 320 }}>
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                   attribution="© OpenStreetMap contributors"
        ></TileLayer>
            {chargers.map(charger => (
                <CircleMarker
                    center={[charger.latitude, charger.longitude]}
                    key={charger.id}
                    radius={8}
                    pathOptions={{
                            color: 'var(--marker-stroke)',
                            fillColor: 'var(--marker-fill)',
                            fillOpacity: 0.95,
                            weight: 2,
                    }}
                    eventHandlers={{ click: () => onSelectCharger(charger.id) }}
                />
            ))}
</MapContainer>
)}


