# BAT Mobile

Aplicativo multiplataforma do BAT (Busca de Ativos Tijuca), desenvolvido com Expo e React Native. Usa Expo Router para navegação e conecta-se à mesma API do sistema web.

## Tecnologias

- Expo SDK 58
- React Native 0.88 e TypeScript
- Expo Router
- SecureStore para guardar o token em dispositivos nativos e armazenamento local no Web
- Image Picker para fotos de ativos e de perfil

## Requisitos

- Node.js e npm
- Android Studio/emulador para desenvolvimento Android, ou Xcode para iOS
- API do BAT acessível a partir do dispositivo ou emulador

## Configuração

Crie `bat-app/.env` e configure a URL da API:

```env
EXPO_PUBLIC_API_URL=http://localhost:3003
```

Em um dispositivo físico, substitua `localhost` pelo endereço IP do computador que executa a API. O dispositivo e o servidor precisam estar na mesma rede, e a porta da API deve estar acessível.

## Executar

Na pasta `bat-app`:

```bash
npm ci
npm start
```

Use o menu do Expo para abrir o app em um emulador ou dispositivo. Atalhos disponíveis:

```bash
npm run android
npm run ios
npm run web
```

O simulador iOS exige macOS e Xcode. Em Windows, use um dispositivo físico com Expo Go ou desenvolva para Android/Web.

## Funcionalidades

- Login e consulta de ativos
- Cadastro e detalhes de ativos, incluindo foto e movimentações
- Gestão de categorias, conforme as permissões do usuário
- Ordens de serviço: abertura, atribuição, conclusão e cancelamento conforme perfil
- Configurações de perfil, foto e encerramento de sessão
- Tema claro/escuro do sistema

As telas disponíveis usam Expo Router em `src/app/`: `/login`, `/ativos`, `/cadastrarativo`, `/detalheativo`, `/categorias`, `/ordensservico` e `/configuracoes`. A rota inicial redireciona para o login.

## Verificações

```bash
npx tsc --noEmit
npm run lint
```

## Permissões de imagens

O app solicita acesso à galeria para escolher imagens. O uso da câmera para fotografar ativos também está configurado no `app.json`.
