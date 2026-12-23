<?php
require __DIR__.'/admin/base.php';
header('Content-Type: application/javascript; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
try {
    [$data]=siteHG(dbHG());
} catch(Throwable $e){
    if($e->getCode()===1146)$data=initialHG();
    else {http_response_code(503);exit;}
}
foreach(['images','services','scenes','barrios'] as $group){
    $data[$group]=array_values(array_filter($data[$group],fn($item)=>empty($item['hidden'])));
}
$ids=array_column($data['services'],'id');
$data['images']=array_values(array_filter($data['images'],fn($item)=>in_array($item['service'],$ids,true)));
foreach($data['scenes'] as &$scene)if(!in_array($scene['id'],$ids,true))$scene['id']='';
unset($scene);
echo 'window.obras = ',json_encode($data,JSON_HEX_TAG|JSON_HEX_AMP|JSON_THROW_ON_ERROR),';';
