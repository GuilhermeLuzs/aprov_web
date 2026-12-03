import { Button, FormCard, MauricioMascot } from '../../../components';

export default function QrCodeLandingScreen() {
  return (
    <FormCard
      title="Avalie este item no app APROV"
      description="Este QR code é de um produto ou serviço de uma empresa parceira. Abra o app APROV, toque no ícone de QR code no topo do Início e aponte a câmera para ele. Avaliando assim, você ganha o selo de item verificado e recebe as moedas mais rápido."
    >
      <div className="flex justify-center">
        <MauricioMascot mood="starry" size="md" />
      </div>
      <Button label="Conhecer a APROV" to="/" variant="outline" fullWidth />
    </FormCard>
  );
}
