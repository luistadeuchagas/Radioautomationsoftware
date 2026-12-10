# Rádio Software Automation By Luis Tadeu

Software de automação de rádio para **Windows x64**, em preto neon com verde.

## O que o software faz

- Player principal com playlist, modos SEQ / ROT / aleatório e exportação em `.M3U`
- Agendamento de vinhetas e comerciais por dia da semana e horário
- Hora Certa com pasta de locução
- Previsão do tempo ao vivo por cidade, acima do relógio
- Aba de notícias por cidade, como um navegador normal (com busca no Google)
- Aba de streaming, com status de transmissão e gravador/logger (REC)
- Gravação da programação ao vivo (Censura Rádio), mesmo sem transmissão online,
  em MP3 64kbps, com divisão de arquivo na hora cheia
- Aba **Lançamentos**: músicas novas ordenadas pela data de postagem no YouTube,
  com links para as listas oficiais e download do áudio em MP3 128kbps
- Compressor de áudio estilo Breakaway (AGC + limitador) aplicado a tudo que toca
- LEDs estéreo verde / amarelo / vermelho reagindo ao áudio real
- Saídas de áudio detectadas automaticamente em Opções > Saídas

## Como instalar (Windows)

1. Abra a aba **Actions** deste repositório, entre na execução mais recente do
   workflow **Build Windows Installer** e baixe o artefato **instalador-windows**.
   (Ou, quando houver uma versão marcada com tag `v1.0.0`, `v1.1.0` etc., baixe
   o `.exe` direto na aba **Releases**.)
2. Execute o instalador `Radio-Automation-Setup-1.0.0.exe` e siga as telas.
3. O atalho **Rádio Software Automation** aparece na Área de Trabalho e no Menu Iniciar.

> O Windows SmartScreen pode avisar que o aplicativo é de um editor desconhecido,
> porque o instalador não é assinado com certificado pago. Clique em
> "Mais informações" e depois em "Executar assim mesmo".

## Como gerar uma nova versão (Release)

```bash
git tag v1.0.0
git push origin v1.0.0
```

O workflow gera o instalador e publica automaticamente na aba **Releases**.

## Rodar / compilar no seu computador (desenvolvedor)

Pré-requisitos: Node.js 20 ou superior.

```bash
npm install
npm start        # abre o app em modo de teste
npm run dist     # gera o instalador em dist/
```

O app é um pacote Electron que carrega a interface (`index.html`) localmente.
O ícone do instalador é gerado na build por `scripts/make-icon.py`
(microfone verde sobre preto, nas cores do app).

## Estrutura do repositório

| Arquivo | Descrição |
| --- | --- |
| `index.html` | Interface completa do software de rádio |
| `styles.css` | Estilos da interface (preto neon com verde) |
| `app.js` | Lógica da interface (player, agenda, lançamentos, compressor) |
| `main.js` | Janela principal do Electron (tela cheia, downloads, links externos) |
| `package.json` | Dependências e configuração do electron-builder |
| `scripts/make-icon.py` | Gera o ícone do app/instalador na build |
| `.github/workflows/build-windows.yml` | Build automática do instalador no GitHub Actions |
