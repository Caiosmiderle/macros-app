# Memória do projeto

## Próximos passos depois do imacros

Registrado a pedido do Caio em 29/12/2026. Nada desta seção entra na primeira versão do novo imacros
(desafio de dieta em grupo); ela orienta as decisões de login e de modelo de dados.

1. Hoje o imacros vive dentro do super app, junto com o Anilha (treino) e o CRUNNING (corrida). Quando o
   novo imacros estiver funcionando redondo, o próximo passo é transformar o super app inteiro num app
   publicável na App Store, para qualquer pessoa usar.
2. Isso pede uma camada nova para o app todo: login único (uma conta só vale para o Anilha, o CRUNNING e o
   imacros), proteção dos dados dos usuários seguindo a LGPD e um backend comum.
3. PWA não entra direto na App Store. Avaliar a melhor forma de empacotar como app nativo (por exemplo
   Capacitor ou React Native/Expo) quando chegar nessa etapa.
4. Por isso, o login e o modelo de dados do novo imacros já devem ser pensados como a conta única do super
   app, para não ter que refazer depois.
5. Monetização futura: anúncios só em recursos não essenciais. Exemplo: quando acabam as fichas ou créditos
   de um recurso extra, a pessoa assiste a uma propaganda para ganhar mais. O essencial (treino, check-in,
   dieta) nunca fica atrás de propaganda, para o usuário ter a experiência completa. Nada disso entra agora,
   só fica registrado.
