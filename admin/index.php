<?php
declare(strict_types=1);
require __DIR__.'/base.php';
header('Cache-Control: no-store');
header("Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
header('X-Content-Type-Options: nosniff');
ini_set('session.use_strict_mode','1');
session_name('HGUERRAADMIN');
session_set_cookie_params(['path'=>rtrim(dirname($_SERVER['SCRIPT_NAME']),'/').'/', 'secure'=>!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off','httponly'=>true,'samesite'=>'Strict']);
if(!session_start()){http_response_code(503);exit('El hosting no pudo iniciar la sesión. Revisá el directorio de sesiones de PHP.');}
$_SESSION['csrf']??=bin2hex(random_bytes(32));
function e($s){return htmlspecialchars((string)$s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function fail($message){throw new DomainException($message);}
function go($page,$msg=''){
    $_SESSION['notice']=$msg;header('Location: ./?tab='.$page, true,303);exit;
}
function token(){echo '<input type="hidden" name="csrf" value="'.e($_SESSION['csrf']).'">';}
function field($key,$label,$value='',$kind='text'){
    echo '<label>'.e($label);
    if($kind==='long')echo '<textarea rows="4" maxlength="2500" required name="'.e($key).'">'.e($value).'</textarea>';
    else echo '<input required type="'.e($kind).'" maxlength="180" name="'.e($key).'" value="'.e($value).'">';
    echo '</label>';
}
function val($name,$len=180){
    $v=trim((string)($_POST[$name]??''));
    if($v===''||strlen($v)>$len*4)fail('Completá todos los campos y revisá el largo del texto.');
    return $v;
}
function passwordHG(){
    $p=$_POST['password']??'';
    if(strlen($p)<12||strlen($p)>72||$p!==($_POST['repeat']??''))fail('Las claves deben coincidir y tener entre 12 y 72 bytes.');
    return $p;
}
function uploadHG($old){
    $f=$_FILES['photo']??null;
    if(!$f||$f['error']===UPLOAD_ERR_NO_FILE){
        if(!$old)fail('Elegí una imagen para publicar.');return $old;
    }
    if($f['error']!==UPLOAD_ERR_OK||$f['size']>8388608)fail('No se pudo subir la foto. Revisá el límite de subida del hosting y los 8 MB del panel.');
    $tmp=$f['tmp_name'];$info=@getimagesize($tmp);
    $ext=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'][$info['mime']??'']??null;
    if(!$ext||$info[0]*$info[1]>36000000||(new finfo(FILEINFO_MIME_TYPE))->file($tmp)!==$info['mime'])fail('Usá JPG, PNG o WebP válidos de hasta 36 megapíxeles.');
    $file='uploads/'.bin2hex(random_bytes(16)).'.'.$ext;
    if(!move_uploaded_file($tmp,dirname(__DIR__).'/'.$file))fail('El servidor no pudo escribir en uploads.');
    return $file;
}
$tabs=['images'=>'Obras','barrios'=>'Barrios','scenes'=>'Portada','services'=>'Servicios','media'=>'Imágenes del sitio','settings'=>'Textos y contacto','account'=>'Mi cuenta'];
$labels=['phone'=>'WhatsApp con código de país, solo números','instagram'=>'Enlace de Instagram','brand'=>'Marca','rubro'=>'Rubro','gallery'=>'Título de la galería','eyebrow'=>'Encabezado de obras','barrios'=>'Título del carrusel de barrios','story'=>'Título de historia','storyLabel'=>'Encabezado de historia','paragraph'=>'Historia · primer párrafo','paragraph2'=>'Historia · segundo párrafo','cta'=>'Título del parallax','contact'=>'Título de contacto','intro'=>'Introducción de contacto','form'=>'Título del formulario','services'=>'Título de servicios','footer'=>'Pie de página','button'=>'Botón de presupuesto','parallaxLabel'=>'Encabezado del parallax'];
$schema=['images'=>['alt'=>'Título de la obra','text'=>'Descripción de la foto'],'barrios'=>['title'=>'Nombre del barrio'],'scenes'=>['title'=>'Título de la portada'],'services'=>['title'=>'Servicio','category'=>'Categoría del filtro','description'=>'Descripción del servicio','quote'=>'Datos para cotizar'],'media'=>['title'=>'Descripción de la imagen'],'settings'=>$labels];
$tab=$_GET['tab']??'images';if(!isset($tabs[$tab]))$tab='images';
$edit=$_GET['edit']??null;
$auth=$setup=$fatal=false;$error='';
$notice=$_SESSION['notice']??'';unset($_SESSION['notice']);
try{
    $db=dbHG();$admin=accountHG($db);$setup=!$admin;
    $auth=$admin&&($_SESSION['user']??0)===(int)$admin['sesion']&&($_SESSION['time']??0)>time()-7200;
    if($auth){$_SESSION['time']=time();[$site,$version]=siteHG($db);}
    if($_SERVER['REQUEST_METHOD']==='POST'){
        if(!hash_equals($_SESSION['csrf'],$_POST['csrf']??''))fail('La sesión venció o el archivo supera el límite del servidor. Actualizá la página.');
        $op=$_POST['op']??'';
        if($setup){
            if(!hash_equals(configHG()['key'],val('key')))fail('Código de activación incorrecto.');
            $login=val('login');
            if(!preg_match('/^[a-zA-Z0-9._-]{3,50}$/D',$login))fail('Usuario de 3 a 50 caracteres, sin espacios ni tildes.');
            installHG($db,$login,passwordHG());go('images','Cuenta creada. Ingresá para administrar el sitio.');
        }
        if(!$auth){
            if((int)$admin['bloqueo']>time())fail('Esperá unos minutos antes de volver a intentar.');
            $valid=password_verify($_POST['password']??'',$admin['clave']);
            if(!$valid||$admin['usuario']!==($_POST['login']??'')){
                $db->query('UPDATE hguerra_admin SET bloqueo=IF(intentos>=6,UNIX_TIMESTAMP()+300,0), intentos=IF(intentos>=6,0,intentos+1) WHERE id=1');
                fail('Usuario o contraseña incorrectos.');
            }
            $db->query('UPDATE hguerra_admin SET intentos=0,bloqueo=0 WHERE id=1');
            session_regenerate_id(true);
            $_SESSION=['csrf'=>bin2hex(random_bytes(32)),'user'=>(int)$admin['sesion'],'time'=>time()];
            go('images');
        }
        if($op==='logout'){$_SESSION=[];session_destroy();header('Location: ./');exit;}
        if($tab==='account'){
            if(!password_verify($_POST['actual']??'',$admin['clave']))fail('Clave actual incorrecta.');
            $hash=password_hash(passwordHG(),PASSWORD_DEFAULT);
            $q=$db->prepare('UPDATE hguerra_admin SET clave=?,sesion=sesion+1 WHERE id=1');
            $q->bind_param('s',$hash);$q->execute();session_regenerate_id(true);$_SESSION['user']++;go('account','Contraseña actualizada.');
        }
        if($version!==(int)($_POST['version']??0))fail('La página cambió. Actualizala antes de guardar.');
        $items=&$site[$tab];$idx=filter_var($_POST['idx']??-1,FILTER_VALIDATE_INT);
        if($tab==='settings'&&$idx!==-1)fail('Acción inválida.');
        if($idx===false||$idx< -1||($idx>=0&&!isset($items[$idx])))fail('Registro inválido.');
        if($op==='save'){
            if(($tab==='media'&&$idx<0)||($tab==='settings'&&$idx!==-1))fail('Registro inválido.');
            $item=$idx<0?[]:$items[$idx];
            foreach($schema[$tab] as $key=>$label)$item[$key]=val($key,2500);
            if($tab==='settings'){
                if(!preg_match('/^[0-9]{8,15}$/D',$item['phone'])||!preg_match('~^https://(www\.)?instagram\.com/[a-zA-Z0-9._]+/?$~D',$item['instagram']))fail('Revisá el número y el enlace de Instagram.');
                $items=$item;
            }else{
                if($tab==='services')$item['id']??='s-'.bin2hex(random_bytes(5));
                if(in_array($tab,['images','scenes'],true)){
                    $ref=val('ref');
                    if(!in_array($ref,array_column($site['services'],'id'),true))fail('Elegí un servicio válido.');
                    $item[$tab==='images'?'service':'id']=$ref;
                }
                if($tab==='scenes')$item['position']=min(100,max(0,(int)($_POST['position']??50))).'%';
                if($tab!=='services')$item['imgUrl']=uploadHG($item['imgUrl']??'');
                $item['hidden']=!isset($_POST['visible']);
                if($idx<0)$items[]=$item;else $items[$idx]=$item;
            }
        }else{
            if($idx<0||$tab==='settings')fail('Acción inválida.');
            if($op==='toggle')$items[$idx]['hidden']=empty($items[$idx]['hidden']);
            elseif($tab!=='media'&&in_array($op,['up','down'],true)){
                $to=$idx+($op==='up'?-1:1);
                if(!isset($items[$to]))fail('Ya está en el extremo de la lista.');
                [$items[$to],$items[$idx]]=[$items[$idx],$items[$to]];
            }else fail('Acción inválida.');
        }
        saveHG($db,$site,$version);go($tab,'Cambios publicados.');
    }
}catch(DomainException $ex){$error=$ex->getMessage();}
catch(Throwable $ex){$fatal=true;$error='No se pudo completar la operación. Revisá la conexión, la ubicación de la carpeta privada y los permisos de MySQL.';error_log('HG admin '.get_class($ex).' '.$ex->getCode());}
?>
<!doctype html><html lang="es-AR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Guerra · Administración</title><link rel="stylesheet" href="panel.css"></head><body>
<header><a href="./"><img src="../assets/marca.svg" alt=""> GUERRA <small>Administración</small></a><a href="../" target="_blank" rel="noopener">Ver sitio ↗</a>
<?php if($auth):?><form method="post"><?php token()?><button name="op" value="logout">Salir</button></form><?php endif?></header>
<main>
<?php if($error):?><p role="alert"><?=e($error)?></p><?php endif;if($notice):?><p role="status"><?=e($notice)?></p><?php endif?>
<?php if($fatal): elseif(!$auth):?>
<form method="post" class="box login"><?php token()?><h1><?=$setup?'Activar el panel':'Iniciar sesión'?></h1>
<?php if($setup)field('key','Código de activación','','password');field('login','Usuario');field('password','Contraseña','','password');if($setup)field('repeat','Repetir contraseña (mínimo 12 caracteres)','','password');?>
<button class="primary"><?=$setup?'Crear cuenta':'Ingresar →'?></button></form>
<?php else:?>
<nav><?php foreach($tabs as $key=>$label):?><a class="<?=$tab===$key?'active':''?>" href="?tab=<?=$key?>"><?=e($label)?></a><?php endforeach?></nav>
<?php if($tab==='account'):?>
<form method="post" class="box login"><?php token()?><h1>Mi cuenta</h1><p><?=e($admin['usuario'])?></p><?php field('actual','Contraseña actual','','password');field('password','Nueva contraseña','','password');field('repeat','Confirmar contraseña','','password')?><button class="primary">Cambiar contraseña</button></form>
<?php elseif($tab==='settings'||$edit!==null):
$idx=$tab==='settings'||$edit==='new'?-1:(int)$edit;
$item=$tab==='settings'?$site['settings']:($site[$tab][$idx]??[]);?>
<form method="post" enctype="multipart/form-data" class="box editor">
<h1><?=e($tabs[$tab])?></h1><?php token()?>
<input type="hidden" name="version" value="<?=$version?>"><input type="hidden" name="idx" value="<?=$idx?>">
<?php if(isset($item['imgUrl'])):?><img class="preview" src="../<?=e($item['imgUrl'])?>" alt="Imagen actual"><?php endif?>
<?php if(!in_array($tab,['settings','services'])):?><label><?=$idx<0?'Subir imagen':'Reemplazar imagen (opcional)'?><input type="file" name="photo" accept="image/png,image/jpeg,image/webp" <?=$idx<0?'required':''?>></label><small>JPG, PNG o WebP, hasta 8 MB o el límite del hosting.</small><?php endif?>
<?php foreach($schema[$tab] as $key=>$label)field($key,$label,$_POST[$key]??$item[$key]??'',in_array($key,['description','text','quote','intro','paragraph','paragraph2'])?'long':'text');?>
<?php if(in_array($tab,['images','scenes'])):?><label>Servicio asociado<select name="ref" required><?php foreach($site['services'] as $srv):?><option value="<?=e($srv['id'])?>" <?=($item['service']??$item['id']??'')===$srv['id']?'selected':''?>><?=e($srv['title']).(!empty($srv['hidden'])?' (oculto)':'')?></option><?php endforeach?></select></label><?php endif?>
<?php if($tab==='scenes'):?><label>Encuadre horizontal (%)<input name="position" type="number" min="0" max="100" value="<?=is_numeric(rtrim($item['position']??'','%'))?(int)$item['position']:50?>"></label><?php endif?>
<?php if($tab!=='settings'):?><label><input type="checkbox" name="visible" <?=empty($item['hidden'])?'checked':''?>> Visible en la web</label><?php endif?>
<div><button class="primary" name="op" value="save">Guardar cambios</button> <a href="?tab=<?=$tab?>">Cancelar</a></div></form>
<?php else:?>
<div class="heading"><h1><?=e($tabs[$tab])?> <small><?=count($site[$tab])?></small></h1><?php if($tab!=='media'):?><a class="primary" href="?tab=<?=$tab?>&amp;edit=new">+ Agregar</a><?php endif?></div>
<?php if($tab==='barrios'):?><p>Subí un escudo y el nombre del barrio. El carrusel aparece cuando hay al menos un barrio visible.</p><?php endif?>
<?php if($tab==='services'):?><p>Al ocultar un servicio se ocultan también sus obras.</p><?php endif?>
<div class="grid">
<?php foreach($site[$tab] as $i=>$row):?>
<article class="box">
<?php if(isset($row['imgUrl'])):?><img class="<?=in_array($tab,['media','barrios'])?'contain':''?>" src="../<?=e($row['imgUrl'])?>" alt=""><?php endif?>
<div><small><?=sprintf('%02d',$i+1)?> · <?=empty($row['hidden'])?'Visible':'Oculto'?></small><h2><?=e($row['alt']??$row['title'])?></h2><p><?=e($row['text']??$row['description']??'')?></p></div>
<form method="post"><?php token()?><input type="hidden" name="version" value="<?=$version?>"><input type="hidden" name="idx" value="<?=$i?>">
<a href="?tab=<?=$tab?>&amp;edit=<?=$i?>">Editar</a><button name="op" value="toggle"><?=empty($row['hidden'])?'Ocultar':'Mostrar'?></button>
<?php if($tab!=='media'):?><button aria-label="Mover arriba" name="op" value="up" <?=$i===0?'disabled':''?>>↑</button><button aria-label="Mover abajo" name="op" value="down" <?=$i===count($site[$tab])-1?'disabled':''?>>↓</button><?php endif?></form>
</article><?php endforeach?>
</div><?php endif;endif?></main></body></html>
